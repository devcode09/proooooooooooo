import { db } from "@/db";
import { typingStatus } from "@/db/schema";
import { authed, json, rateLimit } from "@/lib/server";
import { conversationAccess } from "@/lib/chat";

export const POST = authed<{ id: string }>(async (_req, ctx, user) => {
  rateLimit(`typing:${user.id}`, 120, 60_000);
  const { id } = await ctx.params;
  await conversationAccess(id, user);
  await db.insert(typingStatus).values({ conversationId: id, userId: user.id })
    .onConflictDoUpdate({ target: [typingStatus.conversationId, typingStatus.userId], set: { updatedAt: new Date() } });
  return json({ ok: true });
});
