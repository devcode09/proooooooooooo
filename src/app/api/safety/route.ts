import { z } from "zod";
import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { blockedUsers, reports } from "@/db/schema";
import { authed, HttpError, json, loadProfiles, rateLimit } from "@/lib/server";

export const dynamic = "force-dynamic";

// List blocked users
export const GET = authed(async (_r, _c, user) => {
  const rows = await db.select().from(blockedUsers).where(eq(blockedUsers.blockerId, user.id));
  const map = await loadProfiles(rows.map((r) => r.blockedId), false);
  return json({ blocked: rows.map((r) => ({ id: r.blockedId, name: map.get(r.blockedId)?.fullName ?? "Student", createdAt: r.createdAt })) });
});

const schema = z.object({
  action: z.enum(["report", "block", "unblock"]),
  userId: z.string().uuid(),
  reason: z.string().trim().min(2).max(60).optional(),
  details: z.string().trim().max(1000).optional(),
});

export const POST = authed(async (req, _c, user) => {
  rateLimit(`safety:${user.id}`, 20, 3600_000);
  const d = schema.parse(await req.json());
  if (d.userId === user.id) throw new HttpError(400, "You can't do that to yourself");
  if (d.action === "report") {
    if (!d.reason) throw new HttpError(400, "Please choose a reason");
    await db.insert(reports).values({ reporterId: user.id, reportedId: d.userId, reason: d.reason, details: d.details ?? "" });
    return json({ ok: true });
  }
  if (d.action === "block") {
    await db.insert(blockedUsers).values({ blockerId: user.id, blockedId: d.userId }).onConflictDoNothing();
  } else {
    await db.delete(blockedUsers).where(and(eq(blockedUsers.blockerId, user.id), eq(blockedUsers.blockedId, d.userId)));
  }
  return json({ ok: true });
});

void or;
