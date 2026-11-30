import { z } from "zod";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  campusChannels, channelMembers, conversationMembers, conversations, matches, messages, userPreferences, profiles,
} from "@/db/schema";
import { authed, blockedIds, HttpError, json, loadProfiles } from "@/lib/server";
import { ensureChannels } from "@/lib/chat";

export const dynamic = "force-dynamic";

export const GET = authed(async (_req, _c, user) => {
  await ensureChannels();
  const blocked = await blockedIds(user.id);
  const mems = await db.select().from(conversationMembers).where(eq(conversationMembers.userId, user.id));
  const convIds = mems.map((m) => m.conversationId);
  const direct: unknown[] = [];
  if (convIds.length) {
    const others = await db.select().from(conversationMembers)
      .where(and(inArray(conversationMembers.conversationId, convIds), sql`${conversationMembers.userId} <> ${user.id}`));
    const otherMap = new Map(others.map((o) => [o.conversationId, o.userId]));
    const profs = await loadProfiles([...new Set(others.map((o) => o.userId))]);
    const lasts = await db.execute(sql`
      select distinct on (conversation_id) conversation_id, body, created_at, sender_id from messages
      where conversation_id in (${sql.join(convIds.map((i) => sql`${i}::uuid`), sql`, `)}) order by conversation_id, created_at desc`);
    const unread = await db.execute(sql`
      select m.conversation_id, count(*)::int as c from messages m
      join conversation_members cm on cm.conversation_id = m.conversation_id and cm.user_id = ${user.id}
      where m.sender_id <> ${user.id} and m.created_at > cm.last_read_at
      and m.conversation_id in (${sql.join(convIds.map((i) => sql`${i}::uuid`), sql`, `)}) group by m.conversation_id`);
    const lastMap = new Map((lasts.rows as { conversation_id: string; body: string; created_at: string; sender_id: string }[]).map((r) => [r.conversation_id, r]));
    const unreadMap = new Map((unread.rows as { conversation_id: string; c: number }[]).map((r) => [r.conversation_id, r.c]));
    for (const id of convIds) {
      const o = otherMap.get(id);
      const p = o && profs.get(o);
      if (!o || !p || blocked.has(o)) continue;
      const l = lastMap.get(id);
      direct.push({
        id, profile: p, unread: unreadMap.get(id) ?? 0,
        last: l ? { body: l.body, createdAt: l.created_at, mine: l.sender_id === user.id } : null,
      });
    }
  }
  (direct as { last: { createdAt: string } | null }[]).sort((a, b) =>
    (b.last ? +new Date(b.last.createdAt) : 0) - (a.last ? +new Date(a.last.createdAt) : 0));

  const chans = await db.select().from(campusChannels).orderBy(campusChannels.name);
  const joined = await db.select().from(channelMembers).where(eq(channelMembers.userId, user.id));
  const counts = await db.select({ id: channelMembers.channelId, c: sql<number>`count(*)::int` }).from(channelMembers).groupBy(channelMembers.channelId);
  const jset = new Set(joined.map((j) => j.channelId));
  const cmap = new Map(counts.map((c) => [c.id, c.c]));
  return json({
    direct,
    channels: chans.map((c) => ({
      id: c.id, slug: c.slug, name: c.name, description: c.description, kind: c.kind,
      conversationId: c.conversationId, joined: jset.has(c.id), members: cmap.get(c.id) ?? 0,
    })),
  });
});

// Start (or reuse) a one-to-one conversation
export const POST = authed(async (req, _c, user) => {
  const { userId } = z.object({ userId: z.string().uuid() }).parse(await req.json());
  if (userId === user.id) throw new HttpError(400, "You can't message yourself");
  if ((await blockedIds(user.id)).has(userId)) throw new HttpError(403, "You can't message this user");
  const [target] = await db.select({ pref: userPreferences, p: profiles }).from(profiles)
    .leftJoin(userPreferences, eq(userPreferences.userId, profiles.userId)).where(eq(profiles.userId, userId));
  if (!target) throw new HttpError(404, "User not found");
  const [a, b] = [user.id, userId].sort();
  const ms = await db.select().from(matches).where(and(eq(matches.userA, a), eq(matches.userB, b)));
  if (!ms.length && target.pref?.allowMessagesFrom !== "everyone")
    throw new HttpError(403, "This student only accepts messages from matches.");

  const existing = await db.execute(sql`
    select c.id from conversations c
    join conversation_members m1 on m1.conversation_id = c.id and m1.user_id = ${user.id}
    join conversation_members m2 on m2.conversation_id = c.id and m2.user_id = ${userId}
    where c.type = 'direct' limit 1`);
  if (existing.rows[0]) return json({ id: (existing.rows[0] as { id: string }).id });
  const [conv] = await db.insert(conversations).values({ type: "direct" }).returning();
  await db.insert(conversationMembers).values([{ conversationId: conv.id, userId: user.id }, { conversationId: conv.id, userId }]);
  return json({ id: conv.id }, 201);
});

void desc; void messages;
