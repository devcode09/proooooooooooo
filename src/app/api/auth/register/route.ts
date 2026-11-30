import { z } from "zod";
import { db } from "@/db";
import { users, profiles, userPreferences } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  api, clientIp, createSession, emailDomainAllowed, hashPassword, HttpError, json, rateLimit, requireUpesEmail,
} from "@/lib/server";
import { issueEmailToken } from "@/lib/authflow";
import { BRANCHES, CAMPUSES, ageFromDob } from "@/lib/constants";

const schema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128)
    .regex(/[A-Za-z]/, "Password needs a letter").regex(/[0-9]/, "Password needs a number"),
  confirmPassword: z.string(),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter your date of birth"),
  campus: z.enum(CAMPUSES),
  branch: z.enum(BRANCHES),
  year: z.coerce.number().int().min(1).max(5),
});

export const POST = api(async (req) => {
  rateLimit(`register:${clientIp(req)}`, 10, 3600_000);
  const d = schema.parse(await req.json());
  if (d.password !== d.confirmPassword) throw new HttpError(400, "Passwords do not match");
  const age = ageFromDob(d.dob);
  if (age === null || age < 16 || age > 80) throw new HttpError(400, "You must be at least 16 years old to join CampusCupid");
  if (requireUpesEmail() && !emailDomainAllowed(d.email))
    throw new HttpError(400, "Please register with your official UPES email address");
  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, d.email));
  if (exists) throw new HttpError(409, "An account with this email already exists");

  const [u] = await db.insert(users).values({
    email: d.email, fullName: d.fullName, dob: d.dob, passwordHash: hashPassword(d.password),
  }).returning();
  await db.insert(profiles).values({ userId: u.id, campus: d.campus, branch: d.branch, year: d.year });
  await db.insert(userPreferences).values({ userId: u.id });
  await createSession(u.id);
  const t = await issueEmailToken(req, u, "verify");
  return json({ ok: true, emailSent: t.sent, devLink: t.devLink, upesEmail: emailDomainAllowed(d.email) }, 201);
});
