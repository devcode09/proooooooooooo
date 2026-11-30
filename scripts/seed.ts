/**
 * DEVELOPMENT ONLY — seeds clearly-flagged demo students so Discover/Explore aren't empty
 * on a fresh database. Demo users are marked `is_demo = true`, show a "Demo profile" badge in the UI,
 * and cannot log in (random password hash). Never run this against a production database.
 *
 *   npx tsx scripts/seed.ts
 */
import "dotenv/config";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "true") {
    console.error("Refusing to seed demo data in production (set ALLOW_DEMO_SEED=true to override).");
    process.exit(1);
  }
  const { db, pool } = await import("../src/db");
  const { users, profiles, userPreferences, interests, userInterests } = await import("../src/db/schema");
  const { INTERESTS, DAYS, SLOTS } = await import("../src/lib/constants");
  await db.insert(interests).values(INTERESTS).onConflictDoNothing();
  const all = await db.select().from(interests);

  const demo = [
    ["Riya Sharma", "Computer Science (CSE)", 2, "Bidholi", ["coding", "music", "startups", "reading"], ["friendship", "study"]],
    ["Kabir Mehta", "AI & Machine Learning", 3, "Bidholi", ["coding", "gaming", "technology", "anime"], ["friendship", "study", "dating"]],
    ["Ananya Rawat", "Design", 2, "Kandoli", ["design", "photography", "travelling", "music"], ["friendship", "dating"]],
    ["Aditya Negi", "Mechanical", 1, "Kandoli", ["sports", "gym", "gaming", "movies"], ["friendship"]],
    ["Meera Joshi", "Business / Management", 4, "Kandoli", ["entrepreneurship", "startups", "reading", "travelling"], ["friendship", "study", "dating"]],
    ["Harsh Bisht", "Cyber Security", 3, "Bidholi", ["technology", "coding", "anime", "gaming"], ["study", "friendship"]],
    ["Simran Kaur", "Computer Science (CSE)", 1, "Bidholi", ["dance", "music", "movies", "photography"], ["friendship", "dating"]],
    ["Rohan Thapa", "Electrical", 2, "Bidholi", ["gym", "sports", "technology", "music"], ["friendship", "study"]],
  ] as const;

  let created = 0;
  for (const [i, d] of demo.entries()) {
    const email = `demo${i + 1}@demo.campuscupid.invalid`;
    const [exists] = await db.select().from(users).where(eq(users.email, email));
    if (exists) continue;
    const [u] = await db.insert(users).values({
      email, fullName: d[0], dob: `${2002 + (i % 3)}-0${(i % 9) + 1}-15`, emailVerified: true, isDemo: true,
      passwordHash: "x:" + crypto.randomBytes(32).toString("hex"),
    }).returning();
    await db.insert(profiles).values({
      userId: u.id, branch: d[1], year: d[2], campus: d[3], onboarded: true,
      bio: "Demo profile for development — not a real student.", hobbies: ["chess", "cycling"].slice(0, 1 + (i % 2)), skills: [],
      connectionModes: [...d[5]], availableDays: [...DAYS].filter((_, k) => (k + i) % 2 === 0), timeSlots: [SLOTS[i % 4], SLOTS[(i + 1) % 4]],
    });
    await db.insert(userPreferences).values({ userId: u.id });
    const ids = all.filter((x) => (d[4] as readonly string[]).includes(x.slug)).map((x) => ({ userId: u.id, interestId: x.id }));
    if (ids.length) await db.insert(userInterests).values(ids);
    created++;
  }
  console.log(`Seeded ${created} demo profiles.`);
  await pool.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
