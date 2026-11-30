import "server-only";
import { db } from "@/db";
import { authTokens } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { appUrl, exposeDevLinks, randomToken, sendMail, sha256 } from "@/lib/server";

export async function issueEmailToken(
  req: Request, user: { id: string; email: string; fullName: string }, type: "verify" | "reset",
) {
  await db.delete(authTokens).where(and(eq(authTokens.userId, user.id), eq(authTokens.type, type)));
  const token = randomToken();
  await db.insert(authTokens).values({
    userId: user.id, type, tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + (type === "verify" ? 24 : 1) * 3600_000),
  });
  const path = type === "verify" ? "/verify-email" : "/reset-password";
  const link = `${appUrl(req)}${path}?token=${token}`;
  const subject = type === "verify" ? "Verify your CampusCupid email" : "Reset your CampusCupid password";
  const html = `<div style="font-family:sans-serif"><h2>Hi ${user.fullName.replace(/[<>&]/g, "")},</h2>
    <p>${type === "verify" ? "Confirm your email to unlock all CampusCupid features." : "Use the link below to choose a new password. It expires in 1 hour."}</p>
    <p><a href="${link}">${link}</a></p><p>If this wasn't you, ignore this email.</p></div>`;
  const sent = await sendMail(user.email, subject, html).catch(() => false);
  return { sent, devLink: exposeDevLinks() ? link : undefined };
}

export async function consumeToken(token: string, type: "verify" | "reset") {
  const [row] = await db.select().from(authTokens)
    .where(and(eq(authTokens.tokenHash, sha256(token)), eq(authTokens.type, type)));
  if (!row || row.usedAt || row.expiresAt < new Date()) return null;
  await db.update(authTokens).set({ usedAt: new Date() }).where(eq(authTokens.id, row.id));
  return row.userId;
}
