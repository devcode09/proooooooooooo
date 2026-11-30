import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { api, clientIp, createSession, HttpError, json, rateLimit, verifyPassword } from "@/lib/server";

const schema = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email"), password: z.string().min(1, "Enter your password") });

export const POST = api(async (req) => {
  const d = schema.parse(await req.json());
  rateLimit(`login:${clientIp(req)}:${d.email}`, 8, 10 * 60_000);
  const [u] = await db.select().from(users).where(eq(users.email, d.email));
  if (!u || !verifyPassword(d.password, u.passwordHash)) throw new HttpError(401, "Incorrect email or password");
  await createSession(u.id);
  return json({ ok: true });
});
