import { z } from "zod";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { channelMembers, conversationMembers, messages, typingStatus, users } from "@/db/schema";
import { authed, HttpError, json, loadProfiles, notify, rateLimit } from "@/lib/server";
import { conversationAccess } from "@/lib/chat";

export const dynamic = "force-dynamic";

const idSchema = z.string().uuid();

export const GET = authed<{ id: string }>(async (req, ctx, user) => {
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) throw new HttpError(404, "Not found");
  const access = await conversationAccess(id, user);
  const after = new URL(req.url).searchParams.get("after");
  const afterDate = after ? new Date(after) : null;
  const rows = await db.select().from(messages)
    .where(and(eq(messages.conversationId, id), afterDate && !isNaN(+afterDate) ? gt(messages.createdAt, afterDate) : undefined))
    .orderBy(asc(messages.createdAt)).limit(300);

  if (access.type === "direct") {
    await db.update(conversationMembers).set({ lastReadAt: new Date() })
      .where(and(eq(conversationMembers.conversationId, id), eq(conversationMembers.userId, user.id)));
  }
  const senderIds = [...new Set(rows.map((r) => r.senderId))];
  const profs = await loadProfiles([...senderIds, ...(access.other ? [access.other] : [])]);
  const senders: Record<string, { name: string; avatarUrl: string | null }> = {};
  for (const s of senderIds) { const p = profs.get(s); senders[s] = { name: p?.fullName ?? "Former student", avatarUrl: p?.avatarUrl ?? null }; }

  const typing = await db.select({ userId: typingStatus.userId, name: users.fullName }).from(typingStatus)
    .innerJoin(users, eq(users.id, typingStatus.userId))
    .where(and(eq(typingStatus.conversationId, id), sql`${typingStatus.userId} <> ${user.id}`, sql`${typingStatus.updatedAt} > now() - interval '5 seconds'`));

  return json({
    messages: rows.map((m) => ({ id: m.id, senderId: m.senderId, mine: m.senderId === user.id, body: m.body, createdAt: m.createdAt })),
    senders, typing: typing.map((t) => t.name.split(" ")[0]),
    other: access.other ? profs.get(access.other) ?? null : null,
    type: access.type, channel: access.type === "channel" ? { name: access.channel.name, description: access.channel.description } : null,
  });
});

export const POST = authed<{ id: string }>(async (req, ctx, user) => {
  rateLimit(`msg:${user.id}`, 60, 60_000);
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) throw new HttpError(404, "Not found");
  const { body } = z.object({ body: z.string().trim().min(1, "Message can't be empty").max(2000) }).parse(await req.json());
  const access = await conversationAccess(id, user);
  const [m] = await db.insert(messages).values({ conversationId: id, senderId: user.id, body }).returning();
  await db.delete(typingStatus).where(and(eq(typingStatus.conversationId, id), eq(typingStatus.userId, user.id)));
  if (access.other) {
    await notify(access.other, "message", `New message from ${user.fullName}`, body.slice(0, 80), "/chat?c=" + id);
  }
  void channelMembers;
  return json({ message: { id: m.id, senderId: m.senderId, mine: true, body: m.body, createdAt: m.createdAt } }, 201);
});
