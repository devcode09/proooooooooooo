import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, users } from "@/db/schema";
import { authed, HttpError, json, loadProfiles, setUserInterests } from "@/lib/server";
import { BRANCHES, CAMPUSES, DAYS, INTERESTS, MODE_IDS, SLOTS } from "@/lib/constants";

export const dynamic = "force-dynamic";

const list = (max: number) => z.array(z.string().trim().min(1).max(40)).max(max);
const schema = z.object({
  fullName: z.string().trim().min(2).max(80),
  branch: z.enum(BRANCHES),
  year: z.coerce.number().int().min(1).max(5),
  campus: z.enum(CAMPUSES),
  bio: z.string().trim().max(400, "Bio can be up to 400 characters"),
  hobbies: list(12), skills: list(12),
  favoriteMusic: z.string().trim().max(120),
  favoriteActivities: z.string().trim().max(200),
  connectionModes: z.array(z.enum(MODE_IDS)).min(1, "Pick at least one connection mode"),
  availableDays: z.array(z.enum(DAYS)),
  timeSlots: z.array(z.enum(SLOTS)),
  interests: z.array(z.enum(INTERESTS.map((i) => i.slug) as [string, ...string[]])).min(1, "Pick at least one interest").max(15),
  complete: z.boolean().optional(),
});

export const GET = authed(async (_r, _c, user) => {
  const p = (await loadProfiles([user.id])).get(user.id);
  return json({ profile: p, age: user.age, onboarded: user.onboarded });
});

export const PUT = authed(async (req, _c, user) => {
  const d = schema.parse(await req.json());
  if (d.connectionModes.includes("dating") && (user.age === null || user.age < 18))
    throw new HttpError(400, "Dating mode is only available to users aged 18 or above.");
  await db.update(users).set({ fullName: d.fullName }).where(eq(users.id, user.id));
  await db.update(profiles).set({
    branch: d.branch, year: d.year, campus: d.campus, bio: d.bio, hobbies: d.hobbies, skills: d.skills,
    favoriteMusic: d.favoriteMusic, favoriteActivities: d.favoriteActivities, connectionModes: d.connectionModes,
    availableDays: d.availableDays, timeSlots: d.timeSlots, updatedAt: new Date(),
    ...(d.complete ? { onboarded: true } : {}),
  }).where(eq(profiles.userId, user.id));
  await setUserInterests(user.id, d.interests);
  return json({ ok: true });
});
