import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { api, clientIp, json, rateLimit } from "@/lib/server";
import { issueEmailToken } from "@/lib/authflow";

export const POST = api(async (req) => {
  rateLimit(`forgot:${clientIp(req)}`, 5, 3600_000);
  const { email } = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email") }).parse(await req.json());
  const [u] = await db.select().from(users).where(eq(users.email, email));
  let devLink: string | undefined;
  if (u) devLink = (await issueEmailToken(req, u, "reset")).devLink;
  // Same response whether or not the account exists (prevents account enumeration).
  return json({ ok: true, devLink });
});
