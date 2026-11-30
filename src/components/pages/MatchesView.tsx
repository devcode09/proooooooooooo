"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Ghost, Heart, MessageCircle, Sparkles, Star, ThumbsUp } from "lucide-react";
import { Button, Card, EmptyState, ErrorBox, LinkButton, PageHeader, Spinner } from "@/components/common/ui";
import { MiniCard, modeLabel } from "@/components/cards/ProfileCards";
import { useInteract } from "@/components/cards/useInteract";
import { useToast } from "@/components/Providers";
import MysteryPanel from "@/components/pages/MysteryPanel";
import { call, timeAgo, useFetch, type Compat, type Profile } from "@/lib/client";

export type Tab = "matches" | "likes" | "secret" | "mystery";
const TABS: { id: Tab; label: string; href: string; icon: typeof Heart }[] = [
  { id: "matches", label: "Matches", href: "/matches", icon: Heart },
  { id: "likes", label: "Likes You", href: "/likes-you", icon: ThumbsUp },
  { id: "secret", label: "Secret Crush", href: "/secret-crush", icon: EyeOff },
  { id: "mystery", label: "Mystery", href: "/mystery", icon: Ghost },
];

export default function MatchesView({ tab }: { tab: Tab }) {
  return (
    <div>
      <PageHeader title="Matches" subtitle="Your connections, likes and anonymous sparks." icon={<Heart className="h-5 w-5" />} />
      <div className="glass mb-6 grid grid-cols-4 gap-1 rounded-full p-1" role="tablist">
        {TABS.map((t) => (
          <Link key={t.id} href={t.href} role="tab" aria-selected={tab === t.id}
            className={`flex items-center justify-center gap-1.5 rounded-full px-2 py-2.5 text-xs font-bold transition sm:text-sm ${tab === t.id ? "bg-brand-gradient btn-glow" : "text-mute hover:text-white"}`}>
            <t.icon className="h-4 w-4" /><span className="hidden min-[420px]:inline">{t.label}</span>
          </Link>
        ))}
      </div>
      {tab === "matches" && <MatchesTab />}
      {tab === "likes" && <LikesTab />}
      {tab === "secret" && <SecretTab />}
      {tab === "mystery" && <MysteryPanel />}
    </div>
  );
}

function MatchesTab() {
  const router = useRouter();
  const toast = useToast();
  const { data, error, loading, reload } = useFetch<{ items: { id: string; mode: string; createdAt: string; profile: Profile }[] }>("/api/matches?tab=matches");
  const msg = async (id: string) => {
    try { const r = await call<{ id: string }>("/api/chat/conversations", "POST", { userId: id }); router.push(`/chat?c=${r.id}`); }
    catch (e) { toast((e as Error).message, "err"); }
  };
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data?.items.length) return <EmptyState icon={<Heart className="h-7 w-7" />} title="No matches yet" text="Matches appear when two people show interest in each other. Keep discovering!" action={<LinkButton href="/discover">Start discovering</LinkButton>} />;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.items.map((m, i) => (
        <MiniCard key={m.id} p={m.profile} delay={i * 0.04} action={<>
          <Button size="sm" icon={<MessageCircle className="h-4 w-4" />} onClick={() => msg(m.profile.id)}>Message</Button>
          <span className="ml-auto self-center text-xs text-mute">{modeLabel(m.mode)} · {timeAgo(m.createdAt)}</span>
        </>} />
      ))}
    </div>
  );
}

function LikesTab() {
  const { data, error, loading, reload } = useFetch<{ hidden?: boolean; count?: number; items: { id: string; mode: string; kind: string; createdAt: string; profile: Profile; compat: Compat }[] }>("/api/matches?tab=likes");
  const { act, busy } = useInteract(() => reload());
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (data?.hidden) return <EmptyState icon={<EyeOff className="h-7 w-7" />} title={`${data.count} ${data.count === 1 ? "person likes" : "people like"} you`} text="You've chosen to hide who liked you. You can change this in Settings → Privacy." action={<LinkButton href="/settings">Open settings</LinkButton>} />;
  if (!data?.items.length) return <EmptyState icon={<Sparkles className="h-7 w-7" />} title="No new likes yet" text="When someone likes you or sends interest, they'll show up here." action={<LinkButton href="/discover">Discover people</LinkButton>} />;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.items.map((l, i) => (
        <MiniCard key={l.id} p={l.profile} compat={l.compat} delay={i * 0.04} action={<>
          <Button size="sm" loading={busy} icon={<Heart className="h-4 w-4" />} onClick={async () => (await act(l.profile.id, l.mode, "like", l.profile.fullName)) && reload()}>{l.mode === "dating" ? "Like back" : "Accept"}</Button>
          <Button size="sm" variant="ghost" onClick={async () => (await act(l.profile.id, l.mode, "pass")) && reload()}>Pass</Button>
          <span className="ml-auto self-center text-xs text-mute">{l.kind === "super" && <Star className="mr-1 inline h-3 w-3 text-amber-300" />}{modeLabel(l.mode)}</span>
        </>} />
      ))}
    </div>
  );
}

function SecretTab() {
  const { data, error, loading, reload } = useFetch<{ incomingCount: number; items: { id: string; createdAt: string; revealed: boolean; profile: Profile }[] }>("/api/matches?tab=secret");
  const [show, setShow] = useState(false);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  return (
    <div className="space-y-6">
      <Card glow className="flex items-center gap-4 p-5">
        <div className="bg-brand-gradient grid h-12 w-12 shrink-0 place-items-center rounded-2xl"><EyeOff className="h-6 w-6" /></div>
        <div className="flex-1">
          <p className="font-bold">{data!.incomingCount > 0 ? `${data!.incomingCount} ${data!.incomingCount === 1 ? "person has" : "people have"} a secret crush on you 💘` : "No secret admirers yet"}</p>
          <p className="text-sm text-mute">Identities stay hidden. If you also express interest in someone who has a crush on you, you both get matched and revealed.</p>
        </div>
      </Card>
      <div>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Your secret crushes</h2><button onClick={() => setShow(!show)} className="flex items-center gap-1 text-xs text-mute">{show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}{show ? "Hide names" : "Show names"}</button></div>
        {data!.items.length ? (
          <ul className="space-y-2">{data!.items.map((i) => (
            <li key={i.id} className="glass flex items-center gap-3 rounded-2xl p-3">
              <span className="bg-brand-gradient/30 grid h-10 w-10 place-items-center rounded-full bg-brand/20">🤫</span>
              <div className="flex-1"><p className="text-sm font-semibold">{show || i.revealed ? i.profile.fullName : "••••••••"}</p><p className="text-xs text-mute">{i.revealed ? "It's mutual — you matched! 🎉" : `Pending · saved ${timeAgo(i.createdAt)}`}</p></div>
              {i.revealed && <Link href={`/profile/${i.profile.id}`} className="text-sm text-brand">View</Link>}
            </li>))}</ul>
        ) : <EmptyState icon={<EyeOff className="h-7 w-7" />} title="No secret crushes yet" text="On Discover (Dating mode), tap the 🙈 button on a profile to secretly show interest. They'll never know unless they feel the same." action={<LinkButton href="/discover">Go to Discover</LinkButton>} />}
      </div>
    </div>
  );
}
