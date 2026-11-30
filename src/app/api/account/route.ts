import { z } from "zod";
import { db } from "@/db";
import { users, sessions } from "@/db/schema";
import { and, eq, ne } from "drizzle-orm";
import { authed, destroySession, hashPassword, HttpError, json, rateLimit, verifyPassword } from "@/lib/server";

const pw = z.string().min(8, "Password must be at least 8 characters").max(128)
  .regex(/[A-Za-z]/, "Password needs a letter").regex(/[0-9]/, "Password needs a number");

// Change password
export const PUT = authed(async (req, _c, user) => {
  rateLimit(`chpw:${user.id}`, 6, 3600_000);
  const d = z.object({ currentPassword: z.string().min(1), newPassword: pw }).parse(await req.json());
  const [u] = await db.select().from(users).where(eq(users.id, user.id));
  if (!verifyPassword(d.currentPassword, u.passwordHash)) throw new HttpError(400, "Current password is incorrect");
  await db.update(users).set({ passwordHash: hashPassword(d.newPassword) }).where(eq(users.id, user.id));
  // sign out other devices (keep this one by deleting all, then user stays signed in via cookie? -> delete all others is not possible without token id)
  await db.delete(sessions).where(and(eq(sessions.userId, user.id), ne(sessions.id, "")));
  await destroySession();
  return json({ ok: true, relogin: true });
});

// Permanently delete account and all related data (cascades)
export const DELETE = authed(async (req, _c, user) => {
  rateLimit(`delacct:${user.id}`, 3, 3600_000);
  const d = z.object({ password: z.string().min(1, "Enter your password to confirm") }).parse(await req.json());
  const [u] = await db.select().from(users).where(eq(users.id, user.id));
  if (!verifyPassword(d.password, u.passwordHash)) throw new HttpError(400, "Password is incorrect");
  await destroySession();
  await db.delete(users).where(eq(users.id, user.id));
  return json({ ok: true });
});
