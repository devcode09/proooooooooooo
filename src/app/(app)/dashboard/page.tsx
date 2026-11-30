"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Compass, Heart, Megaphone, MapPin, Sparkles, Users, Zap, Lock } from "lucide-react";
import { Avatar, Button, Card, Counter, EmptyState, ErrorBox, LinkButton, Spinner } from "@/components/common/ui";
import { MiniCard } from "@/components/cards/ProfileCards";
import { useAuth } from "@/components/Providers";
import { timeAgo, useFetch, type DiscoverProfile, type Profile } from "@/lib/client";
import { modeLabel } from "@/components/cards/ProfileCards";

type Dash = {
  name: string;
  stats: { todaysMatches: number; newLikes: number; nearbyStudents: number; studySuggestions: number; friendshipSuggestions: number; datingSuggestions: number | null };
  recommended: DiscoverProfile[]; recent: Profile[]; newMatches: { id: string; mode: string; profile: Profile }[];
  announcements: { id: string; title: string; body: string; createdAt: string }[];
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useFetch<Dash>("/api/dashboard", { interval: 30000 });
  if (loading) return <Spinner label="Loading your campus pulse…" />;
  if (error || !data) return <ErrorBox message={error ?? "Couldn't load dashboard"} onRetry={reload} />;
  const s = data.stats;
  const cards = [
    { label: "Today's Matches", v: s.todaysMatches, icon: Heart, href: "/matches", tone: "from-pink-500/30" },
    { label: "New Likes", v: s.newLikes, icon: Zap, href: "/likes-you", tone: "from-amber-500/30" },
    { label: "Nearby Students", v: s.nearbyStudents, icon: MapPin, href: "/explore", tone: "from-emerald-500/30" },
    { label: "Study Buddy Suggestions", v: s.studySuggestions, icon: BookOpen, href: "/discover", tone: "from-indigo-500/30" },
    { label: "Friendship Suggestions", v: s.friendshipSuggestions, icon: Users, href: "/discover", tone: "from-purple-500/30" },
    { label: "Dating Suggestions", v: s.datingSuggestions, icon: Heart, href: "/discover", tone: "from-rose-500/30" },
  ];

  return (
    <div className="space-y-8">
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass glow-border relative overflow-hidden rounded-[32px] p-6 sm:p-10">
        <div className="bg-brand-gradient absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-30 blur-3xl" />
        <div className="relative">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Welcome back, <span className="text-gradient">{data.name}</span>!</h1>
          <p className="mt-2 text-mute">Ready to discover your campus people?</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <LinkButton href="/discover" size="lg"><Compass className="h-5 w-5" />Start Discovering</LinkButton>
            <LinkButton href="/bestie" size="lg" variant="outline"><Sparkles className="h-5 w-5" />Chat with Bestie</LinkButton>
          </div>
        </div>
      </motion.section>

      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Campus Pulse</h2><span className="text-xs text-mute">Live from your campus data</span></div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {cards.map((c, i) => (
            <motion.div key={c.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ y: -4 }}>
              <Link href={c.href} className="glass group relative block overflow-hidden rounded-3xl p-4 sm:p-5">
                <div className={`absolute inset-0 bg-gradient-to-br ${c.tone} to-transparent opacity-0 transition group-hover:opacity-100`} />
                <div className="relative">
                  <c.icon className="mb-3 h-5 w-5 text-brand" />
                  {c.v === null ? <p className="flex items-center gap-1 text-lg font-bold text-mute"><Lock className="h-4 w-4" />18+</p> : <p className="text-3xl font-extrabold sm:text-4xl"><Counter value={c.v} /></p>}
                  <p className="mt-1 text-xs text-mute sm:text-sm">{c.label}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Recommended for you</h2><Link href="/discover" className="flex items-center gap-1 text-sm text-brand">See all <ArrowRight className="h-4 w-4" /></Link></div>
          {data.recommended.length ? (
            <div className="grid gap-4 sm:grid-cols-2">{data.recommended.slice(0, 4).map((p, i) => <MiniCard key={p.id} p={p} compat={p.compat} delay={i * 0.05} />)}</div>
          ) : <EmptyState icon={<Users className="h-7 w-7" />} title="No recommendations yet" text="As more students complete their profiles, your best matches will appear here." action={<LinkButton href="/me/edit">Improve my profile</LinkButton>} />}
        </section>

        <aside className="space-y-6">
          <Link href="/bestie" className="glass glow-border group block rounded-3xl p-5 transition hover:-translate-y-1">
            <div className="bg-brand-gradient btn-glow mb-3 grid h-11 w-11 place-items-center rounded-2xl"><Sparkles className="h-5 w-5" /></div>
            <h3 className="font-bold">Cupid AI Bestie</h3>
            <p className="mt-1 text-sm text-mute">Your 24/7 AI campus companion — exams, hostel life, motivation & more.</p>
          </Link>

          <Card className="p-5">
            <h3 className="mb-3 flex items-center gap-2 font-bold"><Heart className="h-4 w-4 text-rose" />New matches</h3>
            {data.newMatches.length ? <ul className="space-y-3">{data.newMatches.map((m) => (
              <li key={m.id}><Link href={`/profile/${m.profile.id}`} className="flex items-center gap-3 rounded-xl p-1 hover:bg-white/5"><Avatar name={m.profile.fullName} src={m.profile.avatarUrl} size={40} /><div className="min-w-0"><p className="truncate text-sm font-semibold">{m.profile.fullName}</p><p className="text-xs text-mute">{modeLabel(m.mode)}</p></div></Link></li>
            ))}</ul> : <p className="text-sm text-mute">No matches yet. Send a few interests!</p>}
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 flex items-center gap-2 font-bold"><Megaphone className="h-4 w-4 text-brand" />Campus announcements</h3>
            {data.announcements.length ? <ul className="space-y-3">{data.announcements.map((a) => <li key={a.id}><p className="text-sm font-semibold">{a.title}</p><p className="text-xs text-mute">{a.body}</p><p className="mt-0.5 text-[11px] text-zinc-500">{timeAgo(a.createdAt)}</p></li>)}</ul> : <p className="text-sm text-mute">No announcements right now.</p>}
          </Card>
        </aside>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Recently discovered</h2><Link href="/explore" className="flex items-center gap-1 text-sm text-brand">Explore <ArrowRight className="h-4 w-4" /></Link></div>
        {data.recent.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.recent.slice(0, 3).map((p, i) => <MiniCard key={p.id} p={p} delay={i * 0.05} />)}</div>
          : <Card className="p-6 text-sm text-mute">Profiles you like or pass will show up here. <Link href="/discover" className="text-brand underline">Start discovering</Link>. <Button variant="ghost" size="sm" className="hidden" /></Card>}
      </section>
      <p className="hidden">{user?.id}</p>
    </div>
  );
}
