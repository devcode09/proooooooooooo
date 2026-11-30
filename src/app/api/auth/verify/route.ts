import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { api, authed, clientIp, HttpError, json, rateLimit } from "@/lib/server";
import { consumeToken, issueEmailToken } from "@/lib/authflow";

export const POST = api(async (req) => {
  rateLimit(`verify:${clientIp(req)}`, 20, 3600_000);
  const { token } = z.object({ token: z.string().min(10) }).parse(await req.json());
  const userId = await consumeToken(token, "verify");
  if (!userId) throw new HttpError(400, "This verification link is invalid or has expired.");
  await db.update(users).set({ emailVerified: true }).where(eq(users.id, userId));
  return json({ ok: true });
});

// Resend verification email for the logged-in user
export const PUT = authed(async (req, _c, user) => {
  rateLimit(`resend:${user.id}`, 5, 3600_000);
  if (user.emailVerified) return json({ ok: true, already: true });
  const t = await issueEmailToken(req, { id: user.id, email: user.email, fullName: user.fullName }, "verify");
  return json({ ok: true, emailSent: t.sent, devLink: t.devLink });
});
