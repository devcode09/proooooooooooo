import { and, desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { likes, matches } from "@/db/schema";
import { authed, blockedIds, getPrefs, json, loadProfiles } from "@/lib/server";
import { compatibility } from "@/lib/matching";

export const dynamic = "force-dynamic";

export const GET = authed(async (req, _c, user) => {
  const tab = new URL(req.url).searchParams.get("tab") || "matches";
  const blocked = await blockedIds(user.id);

  if (tab === "matches") {
    const rows = await db.select().from(matches)
      .where(or(eq(matches.userA, user.id), eq(matches.userB, user.id))).orderBy(desc(matches.createdAt));
    const list = rows.map((m) => ({ ...m, other: m.userA === user.id ? m.userB : m.userA })).filter((m) => !blocked.has(m.other));
    const map = await loadProfiles(list.map((m) => m.other));
    return json({ items: list.map((m) => ({ id: m.id, mode: m.mode, createdAt: m.createdAt, profile: map.get(m.other) })).filter((m) => m.profile) });
  }

  const mine = await db.select().from(likes).where(eq(likes.fromUser, user.id));
  const myKey = new Map(mine.map((l) => [`${l.toUser}:${l.mode}`, l]));

  if (tab === "likes") {
    const prefs = await getPrefs(user.id);
    const incoming = (await db.select().from(likes)
      .where(and(eq(likes.toUser, user.id), inArray(likes.kind, ["like", "super"]))).orderBy(desc(likes.createdAt)))
      .filter((l) => !blocked.has(l.fromUser) && !myKey.has(`${l.fromUser}:${l.mode}`));
    if (!prefs.showLikesYou) return json({ hidden: true, count: incoming.length, items: [] });
    const map = await loadProfiles([user.id, ...incoming.map((l) => l.fromUser)]);
    const me = map.get(user.id)!;
    return json({
      items: incoming.map((l) => {
        const p = map.get(l.fromUser);
        return p && { id: l.id, mode: l.mode, kind: l.kind, createdAt: l.createdAt, profile: p, compat: compatibility(me, p, l.mode) };
      }).filter(Boolean),
    });
  }

  if (tab === "secret") {
    const sent = mine.filter((l) => l.kind === "secret" && !blocked.has(l.toUser));
    const matched = await db.select().from(matches)
      .where(and(eq(matches.mode, "dating"), or(eq(matches.userA, user.id), eq(matches.userB, user.id))));
    const matchedSet = new Set(matched.map((m) => (m.userA === user.id ? m.userB : m.userA)));
    const incoming = (await db.select().from(likes).where(and(eq(likes.toUser, user.id), eq(likes.kind, "secret"))))
      .filter((l) => !blocked.has(l.fromUser) && !matchedSet.has(l.fromUser));
    const map = await loadProfiles(sent.map((l) => l.toUser));
    // Identities of incoming secret admirers are NEVER returned — only a count.
    return json({
      incomingCount: incoming.length,
      items: sent.map((l) => ({ id: l.id, createdAt: l.createdAt, revealed: matchedSet.has(l.toUser), profile: map.get(l.toUser) })).filter((i) => i.profile),
    });
  }
  return json({ items: [] });
});
