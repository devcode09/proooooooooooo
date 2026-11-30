import { z } from "zod";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { authed, json } from "@/lib/server";

export const dynamic = "force-dynamic";

export const GET = authed(async (req, _c, user) => {
  const countOnly = new URL(req.url).searchParams.get("count") === "1";
  const [u] = await db.select({ c: sql<number>`count(*)::int` }).from(notifications)
    .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  if (countOnly) return json({ unread: u.c });
  const items = await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(100);
  return json({ unread: u.c, items });
});

export const POST = authed(async (req, _c, user) => {
  const d = z.object({ id: z.string().uuid().optional(), all: z.boolean().optional() }).parse(await req.json());
  if (d.all) await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  else if (d.id) await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, user.id), eq(notifications.id, d.id)));
  return json({ ok: true });
});
