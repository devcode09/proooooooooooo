import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { likes, matches } from "@/db/schema";
import { authed, HttpError, json, notify, rateLimit } from "@/lib/server";
import { discoverRows } from "@/lib/discovery";

const schema = z.object({
  toUserId: z.string().uuid(),
  mode: z.enum(["dating", "friendship", "study"]),
  kind: z.enum(["like", "super", "pass", "secret"]),
});

export const POST = authed(async (req, _c, user) => {
  rateLimit(`interact:${user.id}`, 120, 60_000);
  const d = schema.parse(await req.json());
  if (d.toUserId === user.id) throw new HttpError(400, "You can't do that to yourself.");
  if (d.kind === "secret" && d.mode !== "dating") throw new HttpError(400, "Secret Crush is part of Dating mode.");
  const [target] = await discoverRows(user, d.mode, { includeActed: true, onlyId: d.toUserId });
  if (!target) throw new HttpError(404, "This profile isn't available.");

  await db.insert(likes).values({ fromUser: user.id, toUser: d.toUserId, mode: d.mode, kind: d.kind })
    .onConflictDoUpdate({ target: [likes.fromUser, likes.toUser, likes.mode], set: { kind: d.kind, createdAt: new Date() } });

  if (d.kind === "pass") return json({ ok: true, matched: false });

  const [rev] = await db.select().from(likes)
    .where(and(eq(likes.fromUser, d.toUserId), eq(likes.toUser, user.id), eq(likes.mode, d.mode)));
  if (rev && rev.kind !== "pass") {
    const [a, b] = [user.id, d.toUserId].sort();
    const created = await db.insert(matches).values({ userA: a, userB: b, mode: d.mode }).onConflictDoNothing().returning();
    if (created.length) {
      await notify(user.id, "match", "It's a match! 🎉", "You both showed interest. Say hi!", "/matches");
      await notify(d.toUserId, "match", "It's a match! 🎉", `${user.fullName} matched with you.`, "/matches");
    }
    return json({ ok: true, matched: true });
  }

  if (d.kind === "secret") {
    await notify(d.toUserId, "like", "Someone has a secret crush on you 💘", "Identity stays hidden unless you feel the same way.", "/secret-crush");
  } else {
    await notify(d.toUserId, d.kind === "super" ? "like" : "request",
      d.kind === "super" ? "You got a Super Like ⭐" : "New connection interest",
      `${user.fullName} is interested in connecting (${d.mode === "study" ? "Study Buddy" : d.mode}).`, "/likes-you");
  }
  return json({ ok: true, matched: false });
});
