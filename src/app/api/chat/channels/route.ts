import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { channelMembers } from "@/db/schema";
import { authed, json } from "@/lib/server";

export const POST = authed(async (req, _c, user) => {
  const d = z.object({ channelId: z.string().uuid(), action: z.enum(["join", "leave"]) }).parse(await req.json());
  if (d.action === "join") await db.insert(channelMembers).values({ channelId: d.channelId, userId: user.id }).onConflictDoNothing();
  else await db.delete(channelMembers).where(and(eq(channelMembers.channelId, d.channelId), eq(channelMembers.userId, user.id)));
  return json({ ok: true });
});
