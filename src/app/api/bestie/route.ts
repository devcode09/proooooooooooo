import { z } from "zod";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { bestieMessages } from "@/db/schema";
import { authed, HttpError, json, rateLimit } from "@/lib/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const llmKey = () => process.env.LLM_API_KEY || process.env.OPENAI_API_KEY || "";

const PERSONAS: Record<string, string> = {
  fun: "You are warm, upbeat, supportive and a little funny — like a good friend who always has your back.",
  vent: "It's late at night. Be calm, gentle and a great listener. Validate feelings first, keep replies soft and short, and only offer advice if asked.",
  hype: "You are an energetic, playful hype-friend. Use casual slang, light jokes and encouragement. Keep it fun but never mean.",
  study: "You are a focused study-motivation coach. Give concrete, small, actionable steps (Pomodoro, spaced revision, prioritising) and encouragement.",
  career: "You are a practical career mentor for engineering and business students in India. Give honest, structured guidance on skills, internships, projects, resumes and placements.",
};

function systemPrompt(persona: string, name: string) {
  return `You are "Cupid AI Bestie", an AI companion inside CampusCupid, a campus networking website for UPES Dehradun (Bidholi & Kandoli campuses). ${PERSONAS[persona] ?? PERSONAS.fun}
Rules:
- You are an AI. Never claim to be human, a student, or to have a body, hostel or real experiences. If asked, say you're an AI.
- Match the user's language: reply in English, Hinglish (Hindi in Roman script) or a natural mix, as the user writes.
- Be concise (usually under 150 words), friendly, casual, and practical. Use at most a couple of emojis.
- Topics: college life, exams, coding, careers, hostel life, mess food, friendships, relationships, motivation, daily chat, emotional support.
- Don't give medical, legal or financial advice as an expert. Don't invent facts about UPES. If the user seems in crisis or mentions self-harm, respond with care, encourage reaching out to someone they trust, and share India's Tele-MANAS helpline 14416 (24x7) or local emergency services (112).
- Keep relationship advice respectful, consent-focused and age-appropriate. Refuse sexual or harmful content politely.
The user's first name is ${name}.`;
}

function demoReply(text: string, persona: string): string {
  const t = text.toLowerCase();
  const has = (...k: string[]) => k.some((x) => t.includes(x));
  if (has("hurt", "suicide", "kill myself", "end it", "self harm", "die"))
    return "I'm really sorry you're feeling this heavy. You deserve real support right now — please talk to someone you trust, or call Tele-MANAS at 14416 (24x7, free) or 112 in an emergency. I'm an AI and I'm here to listen too. 💜";
  if (has("mess", "food", "eat", "khana", "hungry")) return "Mess food ho gaya boring? Try a protein-packed combo: boiled eggs/paneer + roti + dahi, or grab a fruit bowl and peanut butter sandwich. Cafes near campus are great for a change — check the Campus Spots page! 🍳";
  if (has("exam", "test", "paper", "revision", "study")) return "Exam prep plan: 1) list topics by weightage, 2) 45-min focus blocks with 10-min breaks, 3) solve past papers, 4) sleep 6–7 hours — it boosts recall. Tell me the subject and hours you have and I'll build a schedule. 📚";
  if (has("bored", "boring", "hostel")) return "Bored in hostel? Try: a quick 20-min workout, start a tiny coding project, find a Study Buddy on Discover, or join a Campus Channel in Chat and say hi. 🎮";
  if (has("code", "coding", "dsa", "program")) return "Coding motivation: you don't need to feel ready — just write 20 lines today. Small daily streaks beat weekend marathons. Pick one tiny problem and ship it. 💻🔥";
  if (has("friend", "lonely", "alone", "dost")) return "Making friends takes small steps: join a channel that matches your interests, message someone about a shared hobby, or switch to Friendship mode on Discover. Most people are secretly hoping someone will say hi first! 💜";
  if (has("activity", "activities", "club", "event")) return "Campus ideas: join a coding/design club, form a hackathon team, start a weekend sports game, or explore a nearby café with a new friend. Check Explore for people into the same things. ✨";
  if (has("career", "job", "intern", "placement", "resume")) return "Career basics: build 2–3 solid projects, keep your GitHub and resume clean, apply early for internships, and practice DSA regularly. Share your branch and goal and I'll suggest a roadmap. 🧭";
  if (has("sad", "stress", "anxious", "tension", "tired")) return "That sounds tough, and it's okay to feel this way. Take a slow breath, drink some water, and tell me what's weighing on you most — I'm listening. 🌙";
  if (has("hi", "hello", "hey", "yo")) return "Hey! 👋 Main hoon Cupid AI Bestie — an AI companion. Exams, coding, hostel life, friendships — kuch bhi pooch sakte ho!";
  const tone = persona === "hype" ? "Let's gooo! 🔥" : persona === "vent" ? "I'm here, take your time. 🌙" : persona === "study" ? "Let's break it down. 📚" : persona === "career" ? "Good question. 🧭" : "Got you! 💜";
  return `${tone} I'm running in DEMO MODE (no AI model is connected), so my answers are simple and keyword-based. Ask about exams, mess food, coding, friends or hostel boredom to see what I can do.`;
}

export const GET = authed(async (_r, _c, user) => {
  const rows = await db.select().from(bestieMessages).where(eq(bestieMessages.userId, user.id)).orderBy(desc(bestieMessages.createdAt)).limit(100);
  return json({ demo: !llmKey(), messages: rows.reverse().map((m) => ({ id: m.id, role: m.role, content: m.content, createdAt: m.createdAt })) });
});

export const POST = authed(async (req, _c, user) => {
  rateLimit(`bestie:${user.id}`, 20, 60_000);
  const d = z.object({
    message: z.string().trim().min(1).max(1500),
    persona: z.enum(["fun", "vent", "hype", "study", "career"]).default("fun"),
  }).parse(await req.json());

  await db.insert(bestieMessages).values({ userId: user.id, role: "user", content: d.message, persona: d.persona });
  let reply: string;
  const key = llmKey();
  if (!key) {
    reply = demoReply(d.message, d.persona);
  } else {
    const history = (await db.select().from(bestieMessages).where(eq(bestieMessages.userId, user.id)).orderBy(desc(bestieMessages.createdAt)).limit(14)).reverse();
    const base = (process.env.LLM_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.LLM_MODEL || "gpt-4o-mini", temperature: 0.8, max_tokens: 500,
        messages: [{ role: "system", content: systemPrompt(d.persona, user.fullName.split(" ")[0]) },
          ...history.map((m) => ({ role: m.role, content: m.content }))],
      }),
      signal: AbortSignal.timeout(45_000),
    }).catch(() => null);
    if (!res || !res.ok) throw new HttpError(502, "Cupid AI Bestie couldn't reach the AI service. Please try again in a moment.");
    const data = await res.json();
    reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new HttpError(502, "The AI service returned an empty reply. Please try again.");
  }
  const [m] = await db.insert(bestieMessages).values({ userId: user.id, role: "assistant", content: reply, persona: d.persona }).returning();
  return json({ demo: !key, message: { id: m.id, role: "assistant", content: reply, createdAt: m.createdAt } });
});

export const DELETE = authed(async (_r, _c, user) => {
  await db.delete(bestieMessages).where(eq(bestieMessages.userId, user.id));
  return json({ ok: true });
});

void asc;
