import { z } from "zod";
import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { likes, matches, userPreferences, blockedUsers, users } from "@/db/schema";
import { authed, getPrefs, HttpError, json, loadProfiles } from "@/lib/server";
import { compatibility } from "@/lib/matching";
import { ageFromDob } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const GET = authed<{ id: string }>(async (_req, ctx, user) => {
  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) throw new HttpError(404, "Profile not found");
  const map = await loadProfiles([user.id, id]);
  const p = map.get(id), me = map.get(user.id)!;
  if (!p) throw new HttpError(404, "Profile not found");

  const [blk] = await db.select().from(blockedUsers).where(or(
    and(eq(blockedUsers.blockerId, user.id), eq(blockedUsers.blockedId, id)),
    and(eq(blockedUsers.blockerId, id), eq(blockedUsers.blockedId, user.id))));
  const iBlocked = blk?.blockerId === user.id;
  if (blk && !iBlocked && id !== user.id) throw new HttpError(404, "Profile not found");

  const [a, b] = [user.id, id].sort();
  const ms = await db.select().from(matches).where(and(eq(matches.userA, a), eq(matches.userB, b)));
  const [pref] = await db.select().from(userPreferences).where(eq(userPreferences.userId, id));
  if (id !== user.id && pref && !pref.accountVisible && !ms.length) throw new HttpError(404, "This profile is private");

  const myLikes = await db.select().from(likes).where(and(eq(likes.fromUser, user.id), eq(likes.toUser, id)));
  const sharedModes = me.modes.filter((m) => p.modes.includes(m));
  const mode = sharedModes.find((m) => m !== "dating") ?? sharedModes[0] ?? "friendship";
  const compat = compatibility(me, p, mode);
  const [target] = await db.select().from(users).where(eq(users.id, id));
  const myPrefs = await getPrefs(user.id);
  const datingOk = (user.age ?? 0) >= 18 && user.emailVerified && (ageFromDob(target.dob) ?? 0) >= 18 && target.emailVerified && p.modes.includes("dating");
  const availableModes = ["friendship", "study", ...(datingOk ? ["dating"] : [])].filter((m) => p.modes.includes(m));
  void myPrefs;
  return json({
    profile: p, compat, compatMode: mode, isSelf: id === user.id, iBlocked,
    matchedModes: ms.map((m) => m.mode),
    myInteractions: Object.fromEntries(myLikes.map((l) => [l.mode, l.kind])),
    availableModes,
    canMessage: id !== user.id && (ms.length > 0 || pref?.allowMessagesFrom === "everyone"),
  });
});
