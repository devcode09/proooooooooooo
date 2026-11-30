import { z } from "zod";
import { db } from "@/db";
import { users, sessions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { api, clientIp, hashPassword, HttpError, json, rateLimit } from "@/lib/server";
import { consumeToken } from "@/lib/authflow";

const schema = z.object({
  token: z.string().min(10),
  password: z.string().min(8, "Password must be at least 8 characters").max(128)
    .regex(/[A-Za-z]/, "Password needs a letter").regex(/[0-9]/, "Password needs a number"),
});

export const POST = api(async (req) => {
  rateLimit(`reset:${clientIp(req)}`, 10, 3600_000);
  const d = schema.parse(await req.json());
  const userId = await consumeToken(d.token, "reset");
  if (!userId) throw new HttpError(400, "This reset link is invalid or has expired.");
  await db.update(users).set({ passwordHash: hashPassword(d.password) }).where(eq(users.id, userId));
  await db.delete(sessions).where(eq(sessions.userId, userId));
  return json({ ok: true });
});
