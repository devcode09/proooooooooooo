"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Ghost, Send, ShieldCheck } from "lucide-react";
import { Button, Card, EmptyState, ErrorBox, Spinner, Tag, Toggle } from "@/components/common/ui";
import { useToast } from "@/components/Providers";
import { interestMap } from "@/components/cards/ProfileCards";
import { call, clock, useFetch } from "@/lib/client";

type Session = { id: string; status: string; iReveal: boolean; theyReveal: boolean; revealed: boolean; alias: string; sharedInterests: string[]; profileId: string | null };

export default function MysteryPanel() {
  const toast = useToast();
  const { data, error, loading, reload, silentReload } = useFetch<{ optIn: boolean; eligible: boolean; sessions: Session[] }>("/api/mystery", { interval: 6000 });
  const [active, setActive] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  if (loading) return <Spinner />;
  if (error || !data) return <ErrorBox message={error ?? "Failed to load"} onRetry={reload} />;
  if (!data.eligible) return <EmptyState icon={<Ghost className="h-7 w-7" />} title="Mystery is for adults (18+)" text="Anonymous chats are limited to users aged 18 and above to keep everyone safe." />;

  const post = async (body: unknown, ok?: string) => {
    try { const r = await call<{ id?: string }>("/api/mystery", "POST", body); if (ok) toast(ok); await reload(); return r; }
    catch (e) { toast((e as Error).message, "err"); return null; }
  };
  const start = async () => { setStarting(true); const r = await post({ action: "start" }, "A mystery connection appeared! 👻"); if (r?.id) setActive(r.id); setStarting(false); };
  const session = data.sessions.find((s) => s.id === active);

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-2">
        <Card glow className="p-5">
          <div className="mb-2 flex items-center gap-2 font-bold"><ShieldCheck className="h-5 w-5 text-emerald-400" />Consent-based & anonymous</div>
          <p className="text-sm text-mute">Opt in to be randomly paired with another opted-in student. You see only a codename and shared interests. Names and photos are revealed only if <b>both</b> of you agree.</p>
          <div className="mt-3"><Toggle checked={data.optIn} onChange={(v) => post({ action: "optin", value: v }, v ? "You're in the Mystery pool" : "You left the Mystery pool")} label="Join Mystery matching" hint="You can leave any time." /></div>
          <Button className="mt-2 w-full" onClick={start} loading={starting} disabled={!data.optIn} icon={<Ghost className="h-4 w-4" />}>Find a mystery match</Button>
          {!data.optIn && <p className="mt-2 text-xs text-mute">Turn on matching to start.</p>}
        </Card>
        <div className="space-y-2">
          {data.sessions.map((s) => (
            <button key={s.id} onClick={() => setActive(s.id)} className={`glass w-full rounded-2xl p-4 text-left transition hover:border-brand/40 ${active === s.id ? "border-brand/60" : ""}`}>
              <div className="flex items-center justify-between"><p className="font-bold">👻 {s.alias}</p>{s.status === "ended" && <Tag tone="muted">Ended</Tag>}{s.revealed && <Tag tone="pink">Revealed</Tag>}</div>
              <p className="mt-1 text-xs text-mute">{s.sharedInterests.length ? `Shared: ${s.sharedInterests.map((i) => interestMap[i]?.name ?? i).join(", ")}` : "No shared interests yet"}</p>
            </button>
          ))}
        </div>
      </div>
      <div className="lg:col-span-3">
        {session ? <Chat key={session.id} s={session} onChange={silentReload} post={post} /> : <EmptyState icon={<Ghost className="h-7 w-7" />} title="Select or start a mystery chat" text="Say hi anonymously — no names, no pressure." />}
      </div>
    </div>
  );
}

function Chat({ s, onChange, post }: { s: Session; onChange: () => void; post: (b: unknown, ok?: string) => Promise<unknown> }) {
  const toast = useToast();
  const { data } = useFetch<{ status: string; messages: { id: string; mine: boolean; body: string; createdAt: string }[] }>(`/api/mystery/${s.id}`, { interval: 3000 });
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [data?.messages.length]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); const b = text.trim(); if (!b) return; setText("");
    try { await call(`/api/mystery/${s.id}`, "POST", { body: b }); onChange(); } catch (er) { toast((er as Error).message, "err"); }
  };
  return (
    <Card className="flex h-[70vh] flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 p-4">
        <div className="flex-1"><p className="font-bold">👻 {s.alias}</p><p className="text-xs text-mute">{s.revealed ? "Identity revealed by mutual consent" : "Anonymous — identities hidden"}</p></div>
        {s.revealed && s.profileId ? <Link href={`/profile/${s.profileId}`} className="bg-brand-gradient rounded-full px-4 py-2 text-sm font-semibold">View profile</Link> : (
          <Button size="sm" variant="outline" disabled={s.iReveal} onClick={() => post({ action: "reveal", sessionId: s.id }, "Reveal request recorded")}>{s.iReveal ? (s.theyReveal ? "Revealing…" : "Waiting for them") : s.theyReveal ? "They want to reveal — reveal me too" : "Reveal me"}</Button>
        )}
        {s.status === "active" && <Button size="sm" variant="danger" onClick={() => post({ action: "end", sessionId: s.id }, "Session ended")}>End</Button>}
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {!data?.messages.length && <p className="py-10 text-center text-sm text-mute">Break the ice! Never share personal details unless you&apos;re comfortable.</p>}
        {data?.messages.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.mine ? "bg-brand-gradient rounded-br-md" : "rounded-bl-md bg-white/10"}`}>{m.body}<span className="mt-0.5 block text-[10px] opacity-60">{clock(m.createdAt)}</span></div>
          </div>
        ))}
        <div ref={end} />
      </div>
      {s.status === "active" ? (
        <form onSubmit={send} className="flex gap-2 border-t border-white/10 p-3">
          <input className="field !rounded-full" value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something…" maxLength={1000} />
          <button aria-label="Send" className="bg-brand-gradient grid h-11 w-11 shrink-0 place-items-center rounded-full"><Send className="h-4 w-4" /></button>
        </form>
      ) : <p className="border-t border-white/10 p-4 text-center text-sm text-mute">This session has ended.</p>}
    </Card>
  );
}
