"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Bot, Mic, MicOff, Send, Sparkles, Trash2 } from "lucide-react";
import { Avatar, Button, ErrorBox, Modal, Spinner } from "@/components/common/ui";
import { useAuth, useToast } from "@/components/Providers";
import { call, clock, useFetch } from "@/lib/client";
import { PERSONAS } from "@/lib/constants";

type M = { id: string; role: "user" | "assistant"; content: string; createdAt: string };
const PROMPTS = ["What should I eat instead of mess food?", "Help me prepare for tomorrow's exam.", "I am bored in my hostel.", "Give me coding motivation.", "Help me make new friends.", "Suggest some interesting campus activities."];

type SR = { start: () => void; stop: () => void; lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

export default function BestiePage() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, error, loading, reload } = useFetch<{ demo: boolean; messages: M[] }>("/api/bestie");
  const [msgs, setMsgs] = useState<M[]>([]);
  const [text, setText] = useState("");
  const [persona, setPersona] = useState<string>("fun");
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [demo, setDemo] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const rec = useRef<SR | null>(null);

  useEffect(() => { if (data) { setMsgs(data.messages); setDemo(data.demo); } }, [data]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs.length, typing]);

  const send = async (content: string) => {
    const t = content.trim(); if (!t || typing) return;
    setText("");
    setMsgs((m) => [...m, { id: "tmp-" + Date.now(), role: "user", content: t, createdAt: new Date().toISOString() }]);
    setTyping(true);
    try {
      const r = await call<{ demo: boolean; message: M }>("/api/bestie", "POST", { message: t, persona });
      setDemo(r.demo); setMsgs((m) => [...m, r.message]);
    } catch (e) { toast((e as Error).message, "err"); }
    setTyping(false);
  };
  const clear = async () => { await call("/api/bestie", "DELETE"); setMsgs([]); setConfirm(false); toast("Chat cleared"); };
  const voice = () => {
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) return toast("Voice input isn't supported in this browser", "err");
    if (listening) { rec.current?.stop(); return; }
    const r = new Ctor(); r.lang = "en-IN"; r.interimResults = false;
    r.onresult = (e) => setText((t) => (t ? t + " " : "") + e.results[0][0].transcript);
    r.onend = () => setListening(false); r.onerror = () => { setListening(false); toast("Couldn't hear that — check mic permission", "err"); };
    rec.current = r; r.start(); setListening(true);
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const p = PERSONAS.find((x) => x.id === persona)!;

  return (
    <div className="glass glow-border flex h-[calc(100vh-9rem)] min-h-[520px] flex-col overflow-hidden rounded-3xl lg:h-[calc(100vh-8rem)]">
      <header className="flex flex-wrap items-center gap-3 border-b border-white/10 p-4">
        <div className="bg-brand-gradient btn-glow float grid h-11 w-11 place-items-center rounded-2xl"><Sparkles className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-extrabold">Cupid AI Bestie <span className="rounded-full bg-brand/20 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">AI</span></h1>
          <p className="truncate text-xs text-mute">Your 24/7 Campus Companion · English & Hinglish</p>
        </div>
        <select className="field !w-auto !rounded-full !py-2 text-sm" value={persona} onChange={(e) => setPersona(e.target.value)} aria-label="Personality mode">{PERSONAS.map((x) => <option key={x.id} value={x.id}>{x.emoji} {x.label}</option>)}</select>
        <button onClick={() => setConfirm(true)} disabled={!msgs.length} aria-label="Clear chat" className="rounded-full p-2.5 text-mute hover:bg-white/10 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
      </header>
      {demo && <div className="flex items-center gap-2 border-b border-amber-400/20 bg-amber-400/10 px-4 py-2 text-xs text-amber-100"><AlertTriangle className="h-4 w-4 shrink-0" /><span><b>Demo mode</b> — no AI model is connected, so replies are simple keyword-based samples. Set <code>LLM_API_KEY</code> on the server for real AI responses.</span></div>}

      <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        {!msgs.length && (
          <div className="mx-auto max-w-lg py-8 text-center">
            <div className="bg-brand-gradient btn-glow float mx-auto mb-4 grid h-16 w-16 place-items-center rounded-3xl"><Bot className="h-8 w-8" /></div>
            <h2 className="text-xl font-extrabold">Hey {user?.fullName.split(" ")[0]}! I&apos;m your AI Bestie 💜</h2>
            <p className="mt-1 text-sm text-mute">I&apos;m an AI — here to chat about college life, exams, coding, careers and more. Bolo, kya chal raha hai?</p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">{PROMPTS.map((q) => <button key={q} onClick={() => send(q)} className="glass rounded-2xl p-3 text-left text-sm transition hover:-translate-y-0.5 hover:border-brand/50">{q}</button>)}</div>
          </div>
        )}
        <AnimatePresence initial={false}>
          {msgs.map((m) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex items-end gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
              {m.role === "user" ? <Avatar name={user?.fullName ?? "You"} src={user?.hasAvatar ? `/api/avatar/${user.id}?v=${user.avatarVersion}` : null} size={32} /> : <span className="bg-brand-gradient grid h-8 w-8 shrink-0 place-items-center rounded-full"><Sparkles className="h-4 w-4" /></span>}
              <div className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-brand-gradient rounded-br-md" : "rounded-bl-md bg-white/10"}`}>
                {m.content}<span className="mt-1 block text-[10px] opacity-60">{clock(m.createdAt)}</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {typing && <div className="flex items-end gap-2"><span className="bg-brand-gradient grid h-8 w-8 place-items-center rounded-full"><Sparkles className="h-4 w-4" /></span><div className="dot-blink rounded-2xl rounded-bl-md bg-white/10 px-4 py-3"><span /><span /><span /></div></div>}
        <div ref={end} />
      </div>

      {msgs.length > 0 && <div className="flex gap-2 overflow-x-auto px-4 pb-2">{PROMPTS.slice(0, 4).map((q) => <button key={q} onClick={() => send(q)} className="shrink-0 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10">{q}</button>)}</div>}
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-center gap-2 border-t border-white/10 p-3">
        <button type="button" onClick={voice} aria-label={listening ? "Stop voice input" : "Start voice input"} className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${listening ? "animate-pulse bg-rose" : "bg-white/5 hover:bg-white/10"}`}>{listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}</button>
        <input className="field !rounded-full" value={text} onChange={(e) => setText(e.target.value)} maxLength={1500} placeholder={`Message your Bestie (${p.label})…`} aria-label="Message" />
        <button disabled={!text.trim() || typing} aria-label="Send" className="bg-brand-gradient btn-glow grid h-11 w-11 shrink-0 place-items-center rounded-full disabled:opacity-40"><Send className="h-4 w-4" /></button>
      </form>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Clear chat history?">
        <p className="text-sm text-mute">This permanently deletes your conversation with Cupid AI Bestie.</p>
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button><Button variant="danger" onClick={clear}>Clear</Button></div>
      </Modal>
    </div>
  );
}
