"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Ban, Flag, Hash, MessageCircle, Search, Send, Smile, Users } from "lucide-react";
import { Avatar, EmptyState, ErrorBox, Spinner } from "@/components/common/ui";
import { BlockModal, ReportModal } from "@/components/cards/SafetyModals";
import { useToast } from "@/components/Providers";
import { call, clock, timeAgo, useFetch, type Profile } from "@/lib/client";

type Direct = { id: string; profile: Profile; unread: number; last: { body: string; createdAt: string; mine: boolean } | null };
type Channel = { id: string; slug: string; name: string; description: string; kind: string; conversationId: string; joined: boolean; members: number };
type Msg = { id: string; senderId: string; mine: boolean; body: string; createdAt: string };
type Thread = { messages: Msg[]; senders: Record<string, { name: string; avatarUrl: string | null }>; typing: string[]; other: Profile | null; type: "direct" | "channel"; channel: { name: string; description: string } | null };

const EMOJIS = ["😀", "😂", "😍", "🥰", "😎", "🤔", "😅", "🙌", "👍", "🔥", "💜", "❤️", "🎉", "📚", "💻", "🎮", "🎵", "☕", "🍕", "✨", "😴", "🤝", "🙏", "👋"];

function ChatApp() {
  const router = useRouter();
  const toast = useToast();
  const sp = useSearchParams();
  const active = sp.get("c");
  const [tab, setTab] = useState<"direct" | "channels">("direct");
  const [search, setSearch] = useState("");
  const { data, error, loading, reload, silentReload } = useFetch<{ direct: Direct[]; channels: Channel[] }>("/api/chat/conversations", { interval: 5000 });

  const open = (id: string) => router.replace(`/chat?c=${id}`);
  const openChannel = async (c: Channel) => {
    try { if (!c.joined) { await call("/api/chat/channels", "POST", { channelId: c.id, action: "join" }); await reload(); } open(c.conversationId); }
    catch (e) { toast((e as Error).message, "err"); }
  };
  const q = search.toLowerCase();
  const directs = (data?.direct ?? []).filter((d) => d.profile.fullName.toLowerCase().includes(q));
  const chans = (data?.channels ?? []).filter((c) => c.name.toLowerCase().includes(q));
  const activeDirect = data?.direct.find((d) => d.id === active);
  const activeChan = data?.channels.find((c) => c.conversationId === active);
  const unreadTotal = (data?.direct ?? []).reduce((a, d) => a + d.unread, 0);

  return (
    <div className="glass flex h-[calc(100vh-9rem)] min-h-[480px] overflow-hidden rounded-3xl lg:h-[calc(100vh-8rem)]">
      <aside className={`w-full flex-col border-r border-white/10 md:flex md:w-80 ${active ? "hidden" : "flex"}`}>
        <div className="space-y-3 p-4">
          <h1 className="text-xl font-extrabold">Campus Chat</h1>
          <div className="relative"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" /><input className="field !rounded-full !py-2 !pl-10" placeholder="Search conversations" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search conversations" /></div>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-white/5 p-1 text-sm font-semibold">
            <button onClick={() => setTab("direct")} className={`rounded-full py-1.5 ${tab === "direct" ? "bg-brand-gradient" : "text-mute"}`}>Direct{unreadTotal > 0 && <span className="ml-1.5 rounded-full bg-white/25 px-1.5 text-xs">{unreadTotal}</span>}</button>
            <button onClick={() => setTab("channels")} className={`rounded-full py-1.5 ${tab === "channels" ? "bg-brand-gradient" : "text-mute"}`}>Channels</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-3">
          {loading ? <Spinner /> : error ? <div className="p-2"><ErrorBox message={error} onRetry={reload} /></div> : tab === "direct" ? (
            directs.length ? directs.map((d) => (
              <button key={d.id} onClick={() => open(d.id)} className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition hover:bg-white/5 ${active === d.id ? "bg-white/10" : ""}`}>
                <Avatar name={d.profile.fullName} src={d.profile.avatarUrl} size={44} online={d.profile.online} />
                <div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><p className="truncate text-sm font-bold">{d.profile.fullName}</p>{d.last && <span className="shrink-0 text-[10px] text-mute">{timeAgo(d.last.createdAt)}</span>}</div>
                  <p className="truncate text-xs text-mute">{d.last ? `${d.last.mine ? "You: " : ""}${d.last.body}` : "Say hi 👋"}</p></div>
                {d.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-rose px-1 text-[11px] font-bold">{d.unread}</span>}
              </button>
            )) : <div className="p-3"><EmptyState icon={<MessageCircle className="h-6 w-6" />} title="No conversations" text="Match with someone or open a profile to start chatting." action={<Link href="/matches" className="text-sm text-brand">View matches</Link>} /></div>
          ) : chans.map((c) => (
            <button key={c.id} onClick={() => openChannel(c)} className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition hover:bg-white/5 ${active === c.conversationId ? "bg-white/10" : ""}`}>
              <span className="bg-brand-gradient/30 grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand/20"><Hash className="h-5 w-5 text-brand" /></span>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{c.name}</p><p className="truncate text-xs text-mute">{c.members} member{c.members === 1 ? "" : "s"} · {c.joined ? "Joined" : "Tap to join"}</p></div>
            </button>
          ))}
        </div>
      </aside>

      <section className={`min-w-0 flex-1 flex-col ${active ? "flex" : "hidden md:flex"}`}>
        {active ? <Thread key={active} id={active} direct={activeDirect} channel={activeChan} onBack={() => router.replace("/chat")} onSent={silentReload} onLeft={() => { router.replace("/chat"); reload(); }} />
          : <div className="grid flex-1 place-items-center p-6"><EmptyState icon={<MessageCircle className="h-7 w-7" />} title="Pick a conversation" text="Message your matches or join a campus channel to meet your people." /></div>}
      </section>
    </div>
  );
}

function Thread({ id, direct, channel, onBack, onSent, onLeft }: { id: string; direct?: Direct; channel?: Channel; onBack: () => void; onSent: () => void; onLeft: () => void }) {
  const toast = useToast();
  const { data, error, silentReload } = useFetch<Thread>(`/api/chat/${id}/messages`, { interval: 2500 });
  const [text, setText] = useState("");
  const [emoji, setEmoji] = useState(false);
  const [report, setReport] = useState(false);
  const [block, setBlock] = useState(false);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const lastTyping = useRef(0);
  const count = data?.messages.length ?? 0;
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [count]);

  const other = data?.other ?? direct?.profile ?? null;
  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const body = text.trim(); if (!body || sending) return;
    setSending(true); setText(""); setEmoji(false);
    try { await call(`/api/chat/${id}/messages`, "POST", { body }); await silentReload(); onSent(); }
    catch (er) { toast((er as Error).message, "err"); setText(body); }
    setSending(false);
  };
  const onType = (v: string) => {
    setText(v);
    if (v && Date.now() - lastTyping.current > 2500) { lastTyping.current = Date.now(); call(`/api/chat/${id}/typing`, "POST").catch(() => {}); }
  };
  const leave = async () => { if (channel) { await call("/api/chat/channels", "POST", { channelId: channel.id, action: "leave" }); onLeft(); } };

  if (error) return <div className="p-6"><ErrorBox message={error} /><button onClick={onBack} className="mt-3 text-sm text-brand">← Back</button></div>;
  const title = data?.type === "channel" ? data.channel?.name : other?.fullName;

  return (
    <>
      <header className="flex items-center gap-3 border-b border-white/10 p-4">
        <button onClick={onBack} className="rounded-full p-1.5 hover:bg-white/10 md:hidden" aria-label="Back"><ArrowLeft className="h-5 w-5" /></button>
        {data?.type === "channel" || channel ? <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand/20"><Hash className="h-5 w-5 text-brand" /></span> : other && <Link href={`/profile/${other.id}`}><Avatar name={other.fullName} src={other.avatarUrl} size={40} online={other.online} /></Link>}
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{title ?? "…"}</p>
          <p className="truncate text-xs text-mute">{data?.typing.length ? <span className="text-brand">{data.typing.join(", ")} typing…</span> : data?.type === "channel" ? data.channel?.description : other?.online ? "Online" : "Offline"}</p>
        </div>
        {data?.type === "channel" ? <button onClick={leave} className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-mute hover:bg-white/5"><Users className="mr-1 inline h-3.5 w-3.5" />Leave</button> : other && (
          <div className="flex gap-1">
            <button onClick={() => setReport(true)} aria-label="Report" title="Report" className="rounded-full p-2 text-mute hover:bg-white/10"><Flag className="h-4 w-4" /></button>
            <button onClick={() => setBlock(true)} aria-label="Block" title="Block" className="rounded-full p-2 text-rose-300 hover:bg-rose-500/10"><Ban className="h-4 w-4" /></button>
          </div>
        )}
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
        {!data ? <Spinner /> : !data.messages.length ? <p className="py-16 text-center text-sm text-mute">No messages yet. Say hello! 👋</p> : data.messages.map((m, i) => {
          const prev = data.messages[i - 1]; const showName = data.type === "channel" && !m.mine && prev?.senderId !== m.senderId;
          return (
            <div key={m.id} className={`flex animate-[fadeUp_.25s_ease] ${m.mine ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[82%]">
                {showName && <p className="mb-0.5 ml-1 text-xs font-semibold text-brand">{data.senders[m.senderId]?.name}</p>}
                <div className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm ${m.mine ? "bg-brand-gradient rounded-br-md" : "rounded-bl-md bg-white/10"}`}>
                  {m.body}<span className="mt-0.5 block text-right text-[10px] opacity-60">{clock(m.createdAt)}</span>
                </div>
              </div>
            </div>
          );
        })}
        {data?.typing.length ? <div className="dot-blink pl-2"><span /><span /><span /></div> : null}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="relative flex items-center gap-2 border-t border-white/10 p-3">
        {emoji && <div className="glass absolute bottom-16 left-3 grid w-64 grid-cols-8 gap-1 rounded-2xl bg-card p-2">{EMOJIS.map((e) => <button type="button" key={e} onClick={() => setText((t) => t + e)} className="rounded-lg p-1 text-lg hover:bg-white/10">{e}</button>)}</div>}
        <button type="button" onClick={() => setEmoji(!emoji)} aria-label="Emoji" className="rounded-full p-2 text-mute hover:bg-white/10"><Smile className="h-5 w-5" /></button>
        <input className="field !rounded-full" value={text} onChange={(e) => onType(e.target.value)} placeholder="Type a message…" maxLength={2000} aria-label="Message" />
        <button disabled={!text.trim() || sending} aria-label="Send message" className="bg-brand-gradient btn-glow grid h-11 w-11 shrink-0 place-items-center rounded-full disabled:opacity-40"><Send className="h-4 w-4" /></button>
      </form>
      {other && data?.type === "direct" && <><ReportModal open={report} onClose={() => setReport(false)} userId={other.id} name={other.fullName} /><BlockModal open={block} onClose={() => setBlock(false)} userId={other.id} name={other.fullName} onDone={onLeft} /></>}
    </>
  );
}

export default function ChatPage() { return <Suspense><ChatApp /></Suspense>; }
