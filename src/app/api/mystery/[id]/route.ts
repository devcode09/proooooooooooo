import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { mysteryMessages, mysterySessions } from "@/db/schema";
import { authed, blockedIds, HttpError, json, rateLimit } from "@/lib/server";

export const dynamic = "force-dynamic";

async function load(id: string, userId: string) {
  if (!z.string().uuid().safeParse(id).success) throw new HttpError(404, "Not found");
  const [s] = await db.select().from(mysterySessions).where(eq(mysterySessions.id, id));
  if (!s || (s.userA !== userId && s.userB !== userId)) throw new HttpError(404, "Session not found");
  const other = s.userA === userId ? s.userB : s.userA;
  if ((await blockedIds(userId)).has(other)) throw new HttpError(403, "This session is unavailable");
  return s;
}

export const GET = authed<{ id: string }>(async (_req, ctx, user) => {
  const s = await load((await ctx.params).id, user.id);
  const rows = await db.select().from(mysteryMessages).where(eq(mysteryMessages.sessionId, s.id)).orderBy(asc(mysteryMessages.createdAt)).limit(300);
  return json({ status: s.status, messages: rows.map((m) => ({ id: m.id, mine: m.senderId === user.id, body: m.body, createdAt: m.createdAt })) });
});

export const POST = authed<{ id: string }>(async (req, ctx, user) => {
  rateLimit(`mysmsg:${user.id}`, 40, 60_000);
  const s = await load((await ctx.params).id, user.id);
  if (s.status !== "active") throw new HttpError(400, "This session has ended");
  const { body } = z.object({ body: z.string().trim().min(1).max(1000) }).parse(await req.json());
  await db.insert(mysteryMessages).values({ sessionId: s.id, senderId: user.id, body });
  return json({ ok: true }, 201);
});
