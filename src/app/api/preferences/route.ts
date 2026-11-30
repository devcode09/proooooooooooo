import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userPreferences } from "@/db/schema";
import { authed, getPrefs, json } from "@/lib/server";

export const dynamic = "force-dynamic";

export const GET = authed(async (_r, _c, user) => json({ prefs: await getPrefs(user.id) }));

const schema = z.object({
  accountVisible: z.boolean(), showOnline: z.boolean(), showLikesYou: z.boolean(),
  allowMessagesFrom: z.enum(["matches", "everyone"]), discoverCampus: z.enum(["any", "same"]),
  discoverMinAge: z.number().int().min(18).max(60), discoverMaxAge: z.number().int().min(18).max(60),
  mysteryOptIn: z.boolean(), notifyLikes: z.boolean(), notifyMatches: z.boolean(),
  notifyMessages: z.boolean(), notifyAnnouncements: z.boolean(),
}).partial();

export const PUT = authed(async (req, _c, user) => {
  const d = schema.parse(await req.json());
  await getPrefs(user.id);
  if (Object.keys(d).length) await db.update(userPreferences).set(d).where(eq(userPreferences.userId, user.id));
  return json({ prefs: await getPrefs(user.id) });
});
