"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight, BadgeCheck, BookOpen, ChevronDown, Compass, Heart, MapPin, MessageCircle, Search, ShieldCheck, Sparkles, Users, Zap,
} from "lucide-react";
import { Footer, Navbar, TeamGrid } from "@/components/marketing/Shared";
import { LinkButton, Particles } from "@/components/common/ui";
import { CompatRing } from "@/components/cards/ProfileCards";

const fade = { initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-80px" }, transition: { duration: 0.6 } };

function Section({ id, eyebrow, title, subtitle, children }: { id?: string; eyebrow: string; title: ReactNode; subtitle?: string; children: ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
      <motion.div {...fade} className="mx-auto mb-12 max-w-3xl text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-brand">{eyebrow}</p>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">{title}</h2>
        {subtitle && <p className="mt-4 text-lg text-mute">{subtitle}</p>}
      </motion.div>
      {children}
    </section>
  );
}

function Hero() {
  const cards = [
    { cls: "left-0 top-6 float", t: "Study Buddy", s: "CSE · Year 2 · Bidholi", tags: ["Coding", "Startups"], c: 92 },
    { cls: "right-0 top-28 float [animation-delay:-2s]", t: "Friendship", s: "Design · Year 3 · Kandoli", tags: ["Music", "Photography"], c: 86 },
    { cls: "left-10 bottom-4 float [animation-delay:-4s]", t: "Team Formation", s: "AI & ML · Year 1", tags: ["Gaming", "Tech"], c: 78 },
  ];
  return (
    <section id="top" className="relative overflow-hidden px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <div className="bg-aurora absolute inset-0" /><div className="bg-grid absolute inset-0" /><Particles count={22} />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-purple-200"><Sparkles className="h-3.5 w-3.5" />Made for UPES Dehradun · Bidholi & Kandoli</span>
          <h1 className="mt-6 text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-7xl">Find Your <span className="text-gradient">Campus People.</span></h1>
          <p className="mt-6 max-w-xl text-lg text-zinc-300 sm:text-xl">Friends, study partners, teammates, or someone special — discover people who match your vibe.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <LinkButton href="/register" size="lg">Start Discovering<ArrowRight className="h-5 w-5" /></LinkButton>
            <LinkButton href="/#features" size="lg" variant="outline">Explore Features</LinkButton>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-mute"><span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-400" />18+ only for dating</span><span className="flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-emerald-400" />Email-verified community</span></div>
        </motion.div>

        <div className="relative mx-auto h-[420px] w-full max-w-md sm:h-[480px]" aria-hidden>
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 480" fill="none">
            <path className="line-dash" d="M110 90 C 200 140, 260 160, 300 190" stroke="url(#l)" strokeWidth="1.5" />
            <path className="line-dash" d="M300 230 C 250 300, 180 340, 130 400" stroke="url(#l)" strokeWidth="1.5" />
            <path className="line-dash" d="M110 90 C 60 200, 60 300, 110 400" stroke="url(#l)" strokeWidth="1.5" />
            <defs><linearGradient id="l"><stop stopColor="#a855f7" /><stop offset="1" stopColor="#ec4899" /></linearGradient></defs>
          </svg>
          <div className="bg-brand-gradient absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30 blur-3xl" />
          {cards.map((c, i) => (
            <motion.div key={c.t} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.15 }} className={`glass glow-border absolute w-60 rounded-3xl p-4 sm:w-64 ${c.cls}`}>
              <div className="flex items-center gap-3">
                <div className="bg-brand-gradient grid h-12 w-12 place-items-center rounded-full"><Users className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1"><p className="font-bold">{c.t}</p><p className="truncate text-xs text-mute">{c.s}</p></div>
                <CompatRing score={c.c} size={44} />
              </div>
              <div className="mt-3 flex gap-1.5">{c.tags.map((t) => <span key={t} className="rounded-full border border-brand/30 bg-brand/10 px-2.5 py-0.5 text-[11px] text-purple-200">{t}</span>)}</div>
            </motion.div>
          ))}
          <span className="glass absolute right-4 top-2 rounded-full px-3 py-1 text-xs float [animation-delay:-1s]">#Coding</span>
          <span className="glass absolute bottom-24 right-2 rounded-full px-3 py-1 text-xs float [animation-delay:-3s]">#Anime</span>
          <span className="glass absolute left-2 top-1/2 rounded-full px-3 py-1 text-xs float [animation-delay:-5s]">#Gym</span>
          <p className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] uppercase tracking-widest text-zinc-500">Illustrative preview</p>
        </div>
      </div>
    </section>
  );
}

const FAQ = [
  ["Who can use CampusCupid?", "Students and members of the UPES Dehradun community (Bidholi and Kandoli campuses). Registration is open to users 16+, and an official UPES email can be required by the platform."],
  ["Is Dating mode safe?", "Dating is restricted to verified adults aged 18+. You control who sees you, can block and report anyone, and Secret Crush / Mystery never reveal identity without mutual consent."],
  ["How is compatibility calculated?", "A weighted score from shared interests, hobbies, campus, branch, year, connection preference and overlapping free time. Every recommendation shows its reasons."],
  ["Is Cupid AI Bestie a real person?", "No — it's an AI companion. It chats in English and Hinglish about college life, exams, coding and more, and never pretends to be human."],
  ["Who can see my profile?", "Only eligible students on CampusCupid, and only if you stay visible. You can hide your profile, online status and who-liked-you list in Settings."],
  ["Can I delete my account?", "Yes. Settings → Delete account permanently removes your profile, matches and messages."],
];

export default function Landing() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="bg-ink">
      <Navbar />
      <Hero />

      <Section eyebrow="The problem" title={<>Thousands of students. <span className="text-gradient">Tiny circles.</span></>} subtitle="Most students only ever interact with their own branch or batch — leaving great teammates, friends and study partners undiscovered.">
        <div className="grid gap-4 sm:grid-cols-3">
          {[["🧱", "Branch & batch bubbles", "You rarely meet people outside your own classroom."], ["📅", "Mismatched schedules", "Finding a study partner who's free when you are is hard."], ["🤫", "Awkward first steps", "Saying hi first feels risky — so most people don't."]].map(([e, t, d], i) => (
            <motion.div key={t} {...fade} transition={{ delay: i * 0.1, duration: 0.6 }} className="glass rounded-3xl p-6"><span className="text-3xl">{e}</span><h3 className="mt-3 font-bold">{t}</h3><p className="mt-1 text-sm text-mute">{d}</p></motion.div>
          ))}
        </div>
      </Section>

      <Section id="features" eyebrow="Features" title={<>One platform, <span className="text-gradient">three ways to connect</span></>} subtitle="Switch modes any time — Dating, Friendship and Study Buddy each have their own discovery feed.">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { i: Heart, t: "Dating ❤️", d: "Verified adults aged 18+. Like, Super Like and private Secret Crush with mutual-consent reveals.", g: "from-pink-500/30" },
            { i: Users, t: "Friendship 💜", d: "Meet people across branches who share your music, games, sports and weekend plans.", g: "from-purple-500/30" },
            { i: BookOpen, t: "Study Buddy 📚", d: "Find partners in your branch and year with overlapping free time slots.", g: "from-indigo-500/30" },
          ].map((m, i) => (
            <motion.div key={m.t} {...fade} transition={{ delay: i * 0.1, duration: 0.6 }} whileHover={{ y: -8 }} className="glass glow-border relative overflow-hidden rounded-3xl p-7">
              <div className={`absolute inset-0 bg-gradient-to-br ${m.g} to-transparent opacity-60`} />
              <div className="relative"><div className="bg-brand-gradient btn-glow mb-5 grid h-12 w-12 place-items-center rounded-2xl"><m.i className="h-6 w-6" /></div><h3 className="text-xl font-extrabold">{m.t}</h3><p className="mt-2 text-sm text-zinc-300">{m.d}</p></div>
            </motion.div>
          ))}
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[[Compass, "Smart Discover", "Swipe-friendly cards with filters."], [MessageCircle, "Real-time chat", "1:1 messages & campus channels."], [Search, "Explore interests", "Browse by category."], [MapPin, "Campus spots", "Cafes, study spots & more on a map."]].map(([I, t, d], i) => {
            const Icon = I as typeof Compass;
            return <motion.div key={t as string} {...fade} transition={{ delay: i * 0.08 }} className="glass rounded-2xl p-5"><Icon className="mb-2 h-5 w-5 text-brand" /><p className="font-bold">{t as string}</p><p className="text-sm text-mute">{d as string}</p></motion.div>;
          })}
        </div>
      </Section>

      <Section id="how" eyebrow="How it works" title={<>From sign-up to <span className="text-gradient">hello</span> in minutes</>}>
        <div className="grid gap-5 md:grid-cols-4">
          {[["01", "Create your account", "Sign up with your university email and verify it."], ["02", "Build your profile", "Pick interests, availability and connection modes."], ["03", "Discover & connect", "Browse matches, send interest, see why you fit."], ["04", "Chat & meet", "Message matches, join channels, find a campus spot."]].map(([n, t, d], i) => (
            <motion.div key={n} {...fade} transition={{ delay: i * 0.1 }} className="glass relative rounded-3xl p-6"><span className="text-gradient text-4xl font-extrabold">{n}</span><h3 className="mt-3 font-bold">{t}</h3><p className="mt-1 text-sm text-mute">{d}</p></motion.div>
          ))}
        </div>
      </Section>

      <Section eyebrow="Compatibility matching" title={<>Matches that <span className="text-gradient">make sense</span></>} subtitle="Transparent, weighted scoring — never random. Every recommendation tells you why.">
        <motion.div {...fade} className="glass glow-border mx-auto grid max-w-3xl items-center gap-8 rounded-[32px] p-8 sm:grid-cols-2">
          <div className="flex flex-col items-center gap-3"><CompatRing score={85} size={140} /><p className="text-xs uppercase tracking-widest text-zinc-500">Example result</p></div>
          <div><p className="mb-3 font-bold">Why this match?</p><ul className="space-y-2 text-sm text-zinc-300">{["4 shared interests", "Same campus", "Similar free time", "Common academic interests"].map((r) => <li key={r} className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-emerald-400" />{r}</li>)}</ul>
            <p className="mt-4 text-xs text-mute">Weights: interests 35 · availability 15 · campus 12 · connection mode 12 · branch 10 · hobbies 8 · year 8.</p></div>
        </motion.div>
      </Section>

      <Section eyebrow="Cupid AI Bestie" title={<>Your 24/7 <span className="text-gradient">campus companion</span></>} subtitle="An AI friend for exams, hostel boredom, coding motivation and career questions — in English and Hinglish.">
        <motion.div {...fade} className="glass glow-border mx-auto max-w-xl space-y-3 rounded-[32px] p-6">
          <p className="mb-1 text-center text-[10px] uppercase tracking-widest text-zinc-500">Example conversation</p>
          <div className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-brand-gradient px-4 py-2 text-sm">Kal exam hai aur kuch samajh nahi aa raha 😵</div>
          <div className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-white/10 px-4 py-2 text-sm"><span className="mb-1 flex items-center gap-1 text-xs text-purple-300"><Sparkles className="h-3 w-3" />Cupid AI Bestie · AI</span>Chill, we&apos;ll fix this. Tell me the subject and how many hours you have — I&apos;ll make a quick revision plan. 📚</div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">{["Exam prep", "Mess food ideas", "Coding motivation", "Make new friends"].map((p) => <span key={p} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs">{p}</span>)}</div>
        </motion.div>
      </Section>

      <Section eyebrow="Verified campus community" title={<>Safe, private and <span className="text-gradient">in your control</span></>}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[[ShieldCheck, "18+ dating", "Age-gated and email-verified."], [BadgeCheck, "Email verification", "Configurable for official UPES emails."], [Zap, "Block & report", "One tap, always available."], [Heart, "Consent-based reveals", "Secret Crush & Mystery stay private until mutual."]].map(([I, t, d], i) => {
            const Icon = I as typeof Heart;
            return <motion.div key={t as string} {...fade} transition={{ delay: i * 0.08 }} className="glass rounded-3xl p-6"><Icon className="mb-3 h-6 w-6 text-emerald-400" /><h3 className="font-bold">{t as string}</h3><p className="mt-1 text-sm text-mute">{d as string}</p></motion.div>;
          })}
        </div>
      </Section>

      <Section eyebrow="Campus discovery" title={<>Two campuses, <span className="text-gradient">one community</span></>} subtitle="Find cafes, food outlets, study spots and hangouts around Bidholi and Kandoli — mapped with OpenStreetMap.">
        <div className="mx-auto grid max-w-3xl gap-5 sm:grid-cols-2">
          {["Bidholi", "Kandoli"].map((c) => <motion.div key={c} {...fade} whileHover={{ y: -6 }} className="glass glow-border rounded-3xl p-8 text-center"><MapPin className="mx-auto mb-3 h-8 w-8 text-brand" /><h3 className="text-xl font-extrabold">{c} Campus</h3><p className="mt-1 text-sm text-mute">UPES Dehradun</p></motion.div>)}
        </div>
      </Section>

      <Section id="team" eyebrow="Meet our team" title={<>The people <span className="text-gradient">behind CampusCupid</span></>}>
        <TeamGrid />
      </Section>

      <Section eyebrow="FAQ" title="Frequently asked questions">
        <div className="mx-auto max-w-3xl space-y-3">
          {FAQ.map(([q, a], i) => (
            <div key={q} className="glass overflow-hidden rounded-2xl">
              <button className="flex w-full items-center justify-between gap-4 p-5 text-left font-semibold" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                {q}<ChevronDown className={`h-5 w-5 shrink-0 transition ${open === i ? "rotate-180 text-brand" : ""}`} />
              </button>
              <AnimatePresence initial={false}>{open === i && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-5 pb-5 text-sm text-mute">{a}</motion.p>}</AnimatePresence>
            </div>
          ))}
        </div>
      </Section>

      <section className="px-4 pb-24 sm:px-6">
        <motion.div {...fade} className="glass glow-border relative mx-auto max-w-5xl overflow-hidden rounded-[40px] px-6 py-16 text-center sm:px-12">
          <div className="bg-brand-gradient absolute -left-20 -top-20 h-72 w-72 rounded-full opacity-30 blur-3xl" /><div className="bg-brand-gradient absolute -bottom-24 -right-16 h-72 w-72 rounded-full opacity-25 blur-3xl" />
          <div className="relative"><h2 className="text-3xl font-extrabold sm:text-5xl">Your campus people are <span className="text-gradient">waiting.</span></h2>
            <p className="mx-auto mt-4 max-w-xl text-mute">Join CampusCupid and make your next friend, study partner or teammate today.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3"><LinkButton href="/register" size="lg">Get Started — it&apos;s free<ArrowRight className="h-5 w-5" /></LinkButton><Link href="/login" className="rounded-full border border-white/15 px-7 py-3.5 font-semibold hover:bg-white/5">I have an account</Link></div></div>
        </motion.div>
      </section>
      <Footer />
    </div>
  );
}
