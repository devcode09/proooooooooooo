import "server-only";
import { and, eq, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { users, profiles, userPreferences, likes } from "@/db/schema";
import { ageFromDob } from "@/lib/constants";
import { blockedIds, getPrefs, HttpError, type SessionUser } from "@/lib/server";

export type Row = {
  id: string; age: number | null; verified: boolean; campus: string | null; branch: string | null;
  year: number | null; modes: string[]; days: string[];
};

/**
 * Candidates the viewer is allowed to see for a mode — enforces privacy (visibility, blocks),
 * age rules (dating = verified adults only) and the viewer's discovery preferences.
 */
export async function discoverRows(
  viewer: SessionUser,
  mode: string | null,
  opts: { includeActed?: boolean; onlyId?: string } = {},
): Promise<Row[]> {
  if (mode === "dating") {
    if (viewer.age === null || viewer.age < 18) throw new HttpError(403, "Dating is only available to verified adults aged 18+.");
    if (!viewer.emailVerified) throw new HttpError(403, "Verify your email to use Dating mode.");
  }
  const prefs = await getPrefs(viewer.id);
  const blocked = await blockedIds(viewer.id);
  const rows = await db
    .select({ u: users, p: profiles, pref: userPreferences })
    .from(users)
    .innerJoin(profiles, eq(profiles.userId, users.id))
    .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
    .where(and(
      ne(users.id, viewer.id), eq(profiles.onboarded, true),
      opts.onlyId ? eq(users.id, opts.onlyId) : undefined,
      or(sql`${userPreferences.accountVisible} is null`, eq(userPreferences.accountVisible, true)),
    ));

  let acted = new Set<string>();
  if (mode && !opts.includeActed) {
    const a = await db.select({ t: likes.toUser }).from(likes).where(and(eq(likes.fromUser, viewer.id), eq(likes.mode, mode)));
    acted = new Set(a.map((x) => x.t));
  }

  return rows.filter(({ u, p }) => {
    if (blocked.has(u.id) || acted.has(u.id)) return false;
    const age = ageFromDob(u.dob);
    if (mode) {
      if (!p.connectionModes.includes(mode)) return false;
      if (mode === "dating") {
        if (age === null || age < 18 || !u.emailVerified) return false;
        if (age < prefs.discoverMinAge || age > prefs.discoverMaxAge) return false;
      }
    }
    if (prefs.discoverCampus === "same" && viewer.campus && p.campus !== viewer.campus) return false;
    return true;
  }).map(({ u, p }) => ({
    id: u.id, age: ageFromDob(u.dob), verified: u.emailVerified, campus: p.campus, branch: p.branch,
    year: p.year, modes: p.connectionModes, days: p.availableDays,
  }));
}
