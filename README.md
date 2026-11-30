# CampusCupid — Find Your Campus People ❤️

A full-stack campus networking **website** for UPES Dehradun (Bidholi & Kandoli): Dating (18+), Friendship and Study-Buddy discovery, weighted compatibility matching, real-time chat, interest Explore, an AI companion ("Cupid AI Bestie"), nearby campus spots and a full privacy/safety toolkit.

> **Stack note.** The brief mentioned Vite + Supabase. This project was built inside a Next.js (App Router) + PostgreSQL + Drizzle ORM environment, so the same product is delivered on that stack:
> Supabase Auth → built-in session auth (scrypt-hashed passwords, HTTP-only cookies) · Supabase Realtime → short-interval polling (chat 2.5 s, notifications 12 s, typing indicators) · Supabase Storage → validated avatar uploads stored in PostgreSQL · RLS → server-side authorization in every API route · React Router → Next.js routing. UI uses Tailwind CSS, Framer Motion and Lucide icons.

## Quick start
```bash
npm install
cp .env.example .env          # set DATABASE_URL
npx drizzle-kit push          # create tables (SQL snapshot also in ./migrations)
npm run dev                   # http://localhost:3000
# optional, development only: flagged demo profiles so Discover isn't empty
npx tsx scripts/seed.ts
```
Production: `npm run build && npm start` (health check at `/api/health`).

## Pages
Landing, Login, Register, Forgot/Reset password, Email verification, Onboarding, Home dashboard, Discover, Profile details, Matches / Likes You / Secret Crush / Mystery, Campus Chat, Explore, Cupid AI Bestie, Campus Spots, Notifications, My Profile, Edit Profile, Settings, About/Team, Privacy, Terms.

## What is real vs. configurable
| Feature | Status |
|---|---|
| Auth, sessions, profiles, matching, likes/matches, chat, channels, notifications, blocking/reporting, settings | Fully working against PostgreSQL |
| Verification & password-reset emails | Needs `RESEND_API_KEY` + `MAIL_FROM`. Without it, links are shown on-screen in an **amber dev notice** (never silently skipped). Set `EXPOSE_DEV_LINKS=false` in production. |
| UPES-only registration | `REQUIRE_UPES_EMAIL=true` + `UPES_EMAIL_DOMAINS` |
| Cupid AI Bestie | Needs `LLM_API_KEY` (OpenAI-compatible; `LLM_BASE_URL`, `LLM_MODEL`). The key stays on the server. Without it the page shows a **DEMO MODE** banner and answers with simple keyword samples. |
| Campus Spots | Live OpenStreetMap data via the Overpass API (cached in `campus_locations`). If unreachable the UI says so. Campus centres are approximate; no places are hard-coded. |
| Demo profiles | Only via `scripts/seed.ts` (dev). Flagged `is_demo`, with a **Demo profile** badge. Dashboard numbers are always real database counts. |

## Matching algorithm (`src/lib/matching.ts`)
Weighted 0–100: interests 35 · availability (days + slots) 15 · campus 12 · connection mode 12 · branch 10 (study 14, dating 5) · hobbies 8 · academic year 8. Each result includes human-readable reasons shown under "Why this match?".

## Safety & privacy
- Dating, Secret Crush and Mystery require age ≥ 18; Dating also requires a verified email.
- Secret Crush: incoming admirers are only ever returned as a **count**; identities are revealed only on mutual interest (a match).
- Mystery: opt-in pairing with codenames; names/photos are revealed only when **both** users consent.
- Block (hides both ways), report, account visibility, online status, who-liked-me and who-can-message controls, cascading account deletion.
- scrypt password hashing; hashed session, reset and verify tokens (single-use); avatar uploads checked by magic bytes and size; Zod validation on all input; in-process rate limiting on auth, messaging, interactions, reports and AI (swap for Redis if you run multiple instances).
- Authorization is enforced server-side in each route (conversation membership, session ownership, blocks, visibility, age gates).

## Team
Abhay (590033632) · Sagar (590032369) · Advik (590033401) · Vansh (590036995)
