import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { avatars } from "@/db/schema";
import { getSessionUser, blockedIds } from "@/lib/server";

export const GET = async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  if (id !== user.id && (await blockedIds(user.id)).has(id)) return new Response("Not found", { status: 404 });
  const [a] = await db.select().from(avatars).where(eq(avatars.userId, id));
  if (!a) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(a.data), {
    headers: { "Content-Type": a.mime, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" },
  });
};
