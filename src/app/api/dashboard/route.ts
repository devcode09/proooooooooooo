import { and, desc, eq, gte, inArray, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { announcements, likes, matches } from "@/db/schema";
import { authed, blockedIds, json, loadProfiles } from "@/lib/server";
import { discoverRows } from "@/lib/discovery";
import { compatibility } from "@/lib/matching";

export const dynamic = "force-dynamic";

export const GET = authed(async (_req, _c, user) => {
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const blocked = await blockedIds(user.id);
  const adult = (user.age ?? 0) >= 18 && user.emailVerified;

  const [allRows, studyRows, friendRows, dateRows, todays, incoming, mine, myMatches, notes] = await Promise.all([
    discoverRows(user, null, { includeActed: true }),
    discoverRows(user, "study"),
    discoverRows(user, "friendship"),
    adult ? discoverRows(user, "dating") : Promise.resolve(null),
    db.select({ c: sql<number>`count(*)::int` }).from(matches)
      .where(and(or(eq(matches.userA, user.id), eq(matches.userB, user.id)), gte(matches.createdAt, startOfDay))),
    db.select().from(likes).where(and(eq(likes.toUser, user.id), inArray(likes.kind, ["like", "super"]))),
    db.select().from(likes).where(eq(likes.fromUser, user.id)),
    db.select().from(matches).where(or(eq(matches.userA, user.id), eq(matches.userB, user.id))).orderBy(desc(matches.createdAt)).limit(30),
    db.select().from(announcements)
      .where(or(sql`${announcements.campus} is null`, eq(announcements.campus, user.campus ?? ""))).orderBy(desc(announcements.createdAt)).limit(5),
  ]);

  const actedKey = new Set(mine.map((l) => `${l.toUser}:${l.mode}`));
  const newLikes = incoming.filter((l) => !blocked.has(l.fromUser) && !actedKey.has(`${l.fromUser}:${l.mode}`)).length;
  const nearby = allRows.filter((r) => r.campus && r.campus === user.campus).length;

  // recommended: best across all modes the viewer can see
  const recIds = [...new Set([...friendRows, ...studyRows, ...(dateRows ?? [])].map((r) => r.id))].slice(0, 150);
  const recentIds = [...new Set(mine.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).map((l) => l.toUser))].slice(0, 6);
  const matchIds = myMatches.filter((m) => !blocked.has(m.userA === user.id ? m.userB : m.userA)).slice(0, 4);
  const need = [user.id, ...recIds, ...recentIds, ...matchIds.map((m) => (m.userA === user.id ? m.userB : m.userA))];
  const map = await loadProfiles(need);
  const me = map.get(user.id)!;
  const recommended = recIds.map((id) => map.get(id)).filter(Boolean)
    .map((p) => ({ ...p!, compat: compatibility(me, p!, "friendship") }))
    .sort((a, b) => b.compat.score - a.compat.score).slice(0, 6);

  return json({
    name: user.fullName.split(" ")[0],
    stats: {
      todaysMatches: todays[0]?.c ?? 0, newLikes, nearbyStudents: nearby,
      studySuggestions: studyRows.length, friendshipSuggestions: friendRows.length,
      datingSuggestions: dateRows ? dateRows.length : null,
    },
    recommended,
    recent: recentIds.map((id) => map.get(id)).filter(Boolean),
    newMatches: matchIds.map((m) => ({ id: m.id, mode: m.mode, profile: map.get(m.userA === user.id ? m.userB : m.userA)! })).filter((m) => m.profile),
    announcements: notes,
  });
});

void ne;
