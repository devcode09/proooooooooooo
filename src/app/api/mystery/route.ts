import { z } from "zod";
import crypto from "node:crypto";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { mysteryMessages, mysterySessions, userPreferences, users, profiles } from "@/db/schema";
import { authed, blockedIds, getPrefs, HttpError, json, loadProfiles, rateLimit } from "@/lib/server";
import { compatibility } from "@/lib/matching";
import { ageFromDob } from "@/lib/constants";

export const dynamic = "force-dynamic";

const ADJ = ["Velvet", "Cosmic", "Midnight", "Golden", "Silent", "Neon", "Misty", "Lunar", "Amber", "Crimson"];
const ANIMAL = ["Fox", "Owl", "Panda", "Otter", "Falcon", "Koala", "Lynx", "Raven", "Tiger", "Dolphin"];
function alias(sessionId: string, partnerId: string) {
  const h = crypto.createHash("sha256").update(sessionId + partnerId).digest();
  return `${ADJ[h[0] % ADJ.length]} ${ANIMAL[h[1] % ANIMAL.length]}`;
}

export const GET = authed(async (_req, _c, user) => {
  const prefs = await getPrefs(user.id);
  const rows = await db.select().from(mysterySessions)
    .where(or(eq(mysterySessions.userA, user.id), eq(mysterySessions.userB, user.id))).orderBy(desc(mysterySessions.createdAt));
  const blocked = await blockedIds(user.id);
  const live = rows.filter((s) => !blocked.has(s.userA === user.id ? s.userB : s.userA));
  const partnerIds = live.map((s) => (s.userA === user.id ? s.userB : s.userA));
  const map = await loadProfiles([user.id, ...partnerIds]);
  const me = map.get(user.id)!;
  const sessions = live.map((s) => {
    const pid = s.userA === user.id ? s.userB : s.userA;
    const p = map.get(pid);
    const iReveal = s.userA === user.id ? s.revealA : s.revealB;
    const theyReveal = s.userA === user.id ? s.revealB : s.revealA;
    const revealed = iReveal && theyReveal;
    return {
      id: s.id, status: s.status, createdAt: s.createdAt, iReveal, theyReveal, revealed,
      alias: revealed && p ? p.fullName : alias(s.id, pid),
      sharedInterests: p ? compatibility(me, p, "friendship").sharedInterests : [],
      profileId: revealed ? pid : null,
    };
  });
  return json({ optIn: prefs.mysteryOptIn, eligible: (user.age ?? 0) >= 18, sessions });
});

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("optin"), value: z.boolean() }),
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("reveal"), sessionId: z.string().uuid() }),
  z.object({ action: z.literal("end"), sessionId: z.string().uuid() }),
]);

export const POST = authed(async (req, _c, user) => {
  rateLimit(`mystery:${user.id}`, 30, 3600_000);
  const d = schema.parse(await req.json());
  if ((user.age ?? 0) < 18) throw new HttpError(403, "Mystery is available to users aged 18+ only.");

  if (d.action === "optin") {
    await getPrefs(user.id);
    await db.update(userPreferences).set({ mysteryOptIn: d.value }).where(eq(userPreferences.userId, user.id));
    return json({ ok: true });
  }

  if (d.action === "start") {
    const prefs = await getPrefs(user.id);
    if (!prefs.mysteryOptIn) throw new HttpError(400, "Turn on Mystery matching first — it's opt-in.");
    const blocked = await blockedIds(user.id);
    const existing = await db.select().from(mysterySessions)
      .where(or(eq(mysterySessions.userA, user.id), eq(mysterySessions.userB, user.id)));
    const paired = new Set(existing.map((s) => (s.userA === user.id ? s.userB : s.userA)));
    const pool = await db.select({ id: users.id, dob: users.dob }).from(userPreferences)
      .innerJoin(users, eq(users.id, userPreferences.userId))
      .innerJoin(profiles, eq(profiles.userId, users.id))
      .where(and(eq(userPreferences.mysteryOptIn, true), eq(userPreferences.accountVisible, true), eq(profiles.onboarded, true)));
    const ids = pool.filter((p) => p.id !== user.id && !blocked.has(p.id) && !paired.has(p.id) && (ageFromDob(p.dob) ?? 0) >= 18).map((p) => p.id);
    if (!ids.length) throw new HttpError(404, "No one new is in the Mystery pool right now. Check back soon!");
    const map = await loadProfiles([user.id, ...ids]);
    const me = map.get(user.id)!;
    const ranked = ids.map((id) => ({ id, s: compatibility(me, map.get(id)!, "friendship").score })).sort((a, b) => b.s - a.s).slice(0, 5);
    const pick = ranked[crypto.randomInt(ranked.length)];
    const [s] = await db.insert(mysterySessions).values({ userA: user.id, userB: pick.id }).returning();
    return json({ ok: true, id: s.id });
  }

  const [s] = await db.select().from(mysterySessions).where(eq(mysterySessions.id, d.sessionId));
  if (!s || (s.userA !== user.id && s.userB !== user.id)) throw new HttpError(404, "Session not found");
  if (d.action === "reveal") {
    await db.update(mysterySessions).set(s.userA === user.id ? { revealA: true } : { revealB: true }).where(eq(mysterySessions.id, s.id));
    return json({ ok: true });
  }
  await db.update(mysterySessions).set({ status: "ended" }).where(eq(mysterySessions.id, s.id));
  return json({ ok: true });
});

void inArray; void mysteryMessages;
