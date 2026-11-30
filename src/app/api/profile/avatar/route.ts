import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { avatars, profiles } from "@/db/schema";
import { authed, HttpError, json, rateLimit } from "@/lib/server";

const MAX = 1_500_000;

function sniff(b: Buffer): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

export const POST = authed(async (req, _c, user) => {
  rateLimit(`avatar:${user.id}`, 10, 3600_000);
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "No file uploaded");
  if (file.size > MAX) throw new HttpError(400, "Image must be under 1.5 MB");
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf); // verify real content type, not just the filename
  if (!mime) throw new HttpError(400, "Only JPEG, PNG or WebP images are allowed");
  await db.insert(avatars).values({ userId: user.id, mime, data: buf })
    .onConflictDoUpdate({ target: avatars.userId, set: { mime, data: buf } });
  await db.update(profiles).set({ hasAvatar: true, avatarVersion: sql`${profiles.avatarVersion} + 1` }).where(eq(profiles.userId, user.id));
  return json({ ok: true });
});

export const DELETE = authed(async (_r, _c, user) => {
  await db.delete(avatars).where(eq(avatars.userId, user.id));
  await db.update(profiles).set({ hasAvatar: false }).where(eq(profiles.userId, user.id));
  return json({ ok: true });
});
