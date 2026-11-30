import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { campusChannels, channelMembers, conversationMembers, conversations } from "@/db/schema";
import { CHANNELS } from "@/lib/constants";
import { blockedIds, HttpError, type SessionUser } from "@/lib/server";

export async function ensureChannels() {
  const existing = await db.select({ slug: campusChannels.slug }).from(campusChannels);
  const have = new Set(existing.map((e) => e.slug));
  for (const c of CHANNELS) {
    if (have.has(c.slug)) continue;
    const [conv] = await db.insert(conversations).values({ type: "channel" }).returning();
    await db.insert(campusChannels).values({ slug: c.slug, name: c.name, description: c.description, kind: c.kind, conversationId: conv.id })
      .onConflictDoNothing();
  }
}

/** Authorise access to a conversation: direct members, or joined channel members. */
export async function conversationAccess(convId: string, user: SessionUser) {
  const [conv] = await db.select().from(conversations).where(eq(conversations.id, convId));
  if (!conv) throw new HttpError(404, "Conversation not found");
  if (conv.type === "direct") {
    const members = await db.select().from(conversationMembers).where(eq(conversationMembers.conversationId, convId));
    if (!members.some((m) => m.userId === user.id)) throw new HttpError(403, "You don't have access to this conversation");
    const other = members.find((m) => m.userId !== user.id)?.userId ?? null;
    if (other && (await blockedIds(user.id)).has(other)) throw new HttpError(403, "This conversation is unavailable");
    return { type: "direct" as const, other };
  }
  const [ch] = await db.select().from(campusChannels).where(eq(campusChannels.conversationId, convId));
  if (!ch) throw new HttpError(404, "Channel not found");
  const [m] = await db.select().from(channelMembers).where(and(eq(channelMembers.channelId, ch.id), eq(channelMembers.userId, user.id)));
  if (!m) throw new HttpError(403, "Join this channel to read and send messages");
  return { type: "channel" as const, other: null, channel: ch };
}
