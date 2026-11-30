import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt, inArray, or } from "drizzle-orm";
import { ZodError } from "zod";
import { db } from "@/db";
import {
  users, sessions, profiles, userPreferences, blockedUsers, userInterests, interests, notifications,
} from "@/db/schema";
import { ageFromDob, INTERESTS } from "@/lib/constants";

/* ---------- errors & responses ---------- */
export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export const json = (data: unknown, status = 200) => Response.json(data, { status });

/* ---------- rate limiting (in-process, per instance) ---------- */
const buckets = new Map<string, { count: number; reset: number }>();
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) { buckets.set(key, { count: 1, reset: now + windowMs }); return; }
  b.count++;
  if (b.count > limit) throw new HttpError(429, "Too many requests. Please slow down and try again shortly.");
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
}
export function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
}

/* ---------- passwords ---------- */
export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}
export function verifyPassword(pw: string, stored: string) {
  const [s, h] = stored.split(":");
  if (!s || !h) return false;
  const hash = crypto.scryptSync(pw, Buffer.from(s, "hex"), 64);
  const target = Buffer.from(h, "hex");
  return hash.length === target.length && crypto.timingSafeEqual(hash, target);
}
export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const randomToken = () => crypto.randomBytes(32).toString("base64url");

/* ---------- sessions ---------- */
const COOKIE = "cc_session";
const SESSION_DAYS = 14;
export async function createSession(userId: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.insert(sessions).values({ id: sha256(token), userId, expiresAt });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", expires: expiresAt,
    secure: process.env.COOKIE_SECURE === "true",
  });
}
export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, sha256(token)));
  jar.delete(COOKIE);
}

export type SessionUser = {
  id: string; email: string; fullName: string; emailVerified: boolean; role: string;
  age: number | null; onboarded: boolean; hasAvatar: boolean; avatarVersion: number;
  campus: string | null; branch: string | null; year: number | null;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({ u: users, p: profiles })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  if (!rows[0]) return null;
  const { u, p } = rows[0];
  if (p && Date.now() - p.lastSeenAt.getTime() > 60_000) {
    await db.update(profiles).set({ lastSeenAt: new Date() }).where(eq(profiles.userId, u.id));
  }
  return {
    id: u.id, email: u.email, fullName: u.fullName, emailVerified: u.emailVerified, role: u.role,
    age: ageFromDob(u.dob), onboarded: !!p?.onboarded, hasAvatar: !!p?.hasAvatar,
    avatarVersion: p?.avatarVersion ?? 0, campus: p?.campus ?? null, branch: p?.branch ?? null, year: p?.year ?? null,
  };
}

type Ctx<P> = { params: Promise<P> };
export function api<P = Record<string, string>>(
  handler: (req: Request, ctx: Ctx<P>) => Promise<Response>,
) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      return await handler(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      if (e instanceof ZodError) return json({ error: e.issues[0]?.message ?? "Invalid input" }, 400);
      if (e instanceof SyntaxError) return json({ error: "Invalid request body" }, 400);
      console.error("[api]", e);
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  };
}
export function authed<P = Record<string, string>>(
  handler: (req: Request, ctx: Ctx<P>, user: SessionUser) => Promise<Response>,
) {
  return api<P>(async (req, ctx) => {
    const user = await getSessionUser();
    if (!user) throw new HttpError(401, "Please log in to continue.");
    return handler(req, ctx, user);
  });
}

/* ---------- blocking / prefs / notifications ---------- */
export async function blockedIds(userId: string): Promise<Set<string>> {
  const rows = await db.select().from(blockedUsers)
    .where(or(eq(blockedUsers.blockerId, userId), eq(blockedUsers.blockedId, userId)));
  return new Set(rows.map((r) => (r.blockerId === userId ? r.blockedId : r.blockerId)));
}
export async function getPrefs(userId: string) {
  await db.insert(userPreferences).values({ userId }).onConflictDoNothing();
  const [p] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId));
  return p;
}

export async function notify(
  userId: string,
  type: "like" | "match" | "message" | "request" | "announcement",
  title: string, body = "", link: string | null = null,
) {
  const prefs = await getPrefs(userId);
  const allowed =
    (type === "like" || type === "request") ? prefs.notifyLikes
    : type === "match" ? prefs.notifyMatches
    : type === "message" ? prefs.notifyMessages
    : prefs.notifyAnnouncements;
  if (!allowed) return;
  await db.insert(notifications).values({ userId, type, title, body, link });
}

/* ---------- public profile loading ---------- */
export type PublicProfile = {
  id: string; fullName: string; age: number | null; branch: string | null; year: number | null;
  campus: string | null; bio: string; hobbies: string[]; skills: string[]; favoriteMusic: string;
  favoriteActivities: string; modes: string[]; days: string[]; slots: string[]; interests: string[];
  avatarUrl: string | null; online: boolean; isDemo: boolean; emailVerified: boolean;
};

export async function loadProfiles(ids: string[], showOnlineFor = true): Promise<Map<string, PublicProfile>> {
  const out = new Map<string, PublicProfile>();
  if (!ids.length) return out;
  const rows = await db
    .select({ u: users, p: profiles, pref: userPreferences })
    .from(users)
    .innerJoin(profiles, eq(profiles.userId, users.id))
    .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
    .where(inArray(users.id, ids));
  const ints = await db
    .select({ userId: userInterests.userId, slug: interests.slug })
    .from(userInterests).innerJoin(interests, eq(interests.id, userInterests.interestId))
    .where(inArray(userInterests.userId, ids));
  const byUser = new Map<string, string[]>();
  for (const i of ints) byUser.set(i.userId, [...(byUser.get(i.userId) ?? []), i.slug]);
  for (const { u, p, pref } of rows) {
    out.set(u.id, {
      id: u.id, fullName: u.fullName, age: ageFromDob(u.dob), branch: p.branch, year: p.year, campus: p.campus,
      bio: p.bio, hobbies: p.hobbies, skills: p.skills, favoriteMusic: p.favoriteMusic,
      favoriteActivities: p.favoriteActivities, modes: p.connectionModes, days: p.availableDays,
      slots: p.timeSlots, interests: byUser.get(u.id) ?? [],
      avatarUrl: p.hasAvatar ? `/api/avatar/${u.id}?v=${p.avatarVersion}` : null,
      online: showOnlineFor && (pref?.showOnline ?? true) && Date.now() - p.lastSeenAt.getTime() < 120_000,
      isDemo: u.isDemo, emailVerified: u.emailVerified,
    });
  }
  return out;
}

export async function setUserInterests(userId: string, slugs: string[]) {
  await db.insert(interests).values(INTERESTS).onConflictDoNothing();
  await db.delete(userInterests).where(eq(userInterests.userId, userId));
  if (!slugs.length) return;
  const rows = await db.select().from(interests).where(inArray(interests.slug, slugs));
  if (rows.length) await db.insert(userInterests).values(rows.map((r) => ({ userId, interestId: r.id })));
}

/* ---------- email ---------- */
export function mailConfigured() { return !!process.env.RESEND_API_KEY; }
export function appUrl(req: Request) {
  return process.env.APP_URL || new URL(req.url).origin;
}
export async function sendMail(to: string, subject: string, html: string) {
  if (!mailConfigured()) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM || "CampusCupid <onboarding@resend.dev>", to, subject, html }),
  });
  return res.ok;
}
export const exposeDevLinks = () => !mailConfigured() && process.env.EXPOSE_DEV_LINKS !== "false";

/* ---------- eligibility ---------- */
export function emailDomainAllowed(email: string) {
  const domains = (process.env.UPES_EMAIL_DOMAINS || "upes.ac.in,stu.upes.ac.in,ddn.upes.ac.in")
    .split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);
  const d = email.split("@")[1]?.toLowerCase() ?? "";
  return domains.some((x) => d === x || d.endsWith("." + x));
}
export const requireUpesEmail = () => process.env.REQUIRE_UPES_EMAIL === "true";
