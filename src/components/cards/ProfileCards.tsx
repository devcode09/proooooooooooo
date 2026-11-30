"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValue, useTransform } from "framer-motion";
import { Clock, GraduationCap, Heart, Info, MapPin, Send, Star, X, EyeOff } from "lucide-react";
import { Avatar, Button, Tag } from "@/components/common/ui";
import type { Compat, Profile } from "@/lib/client";
import { INTERESTS, MODES } from "@/lib/constants";

export const interestMap = Object.fromEntries(INTERESTS.map((i) => [i.slug, i]));
export const modeLabel = (id: string) => MODES.find((m) => m.id === id)?.label ?? id;

export function CompatRing({ score, size = 64 }: { score: number; size?: number }) {
  const r = size / 2 - 5, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={`${score}% compatible`}>
      <svg width={size} height={size} className="-rotate-90">
        <defs><linearGradient id="cg" x1="0" x2="1"><stop offset="0%" stopColor="#a855f7" /><stop offset="100%" stopColor="#ec4899" /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.1)" strokeWidth="5" fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke="url(#cg)" strokeWidth="5" fill="none" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 100) }} transition={{ duration: 1, ease: "easeOut" }} />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-sm font-extrabold">{score}%</span>
    </div>
  );
}

export function Meta({ p }: { p: Profile }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-mute">
      {p.branch && <span className="inline-flex items-center gap-1"><GraduationCap className="h-3.5 w-3.5" />{p.branch}</span>}
      {p.year && <span>Year {p.year}</span>}
      {p.campus && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{p.campus}</span>}
    </div>
  );
}
export const InterestTags = ({ slugs, max = 6, highlight = [] }: { slugs: string[]; max?: number; highlight?: string[] }) => (
  <div className="flex flex-wrap gap-1.5">
    {slugs.slice(0, max).map((s) => <Tag key={s} tone={highlight.includes(s) ? "pink" : "purple"}>{interestMap[s]?.emoji} {interestMap[s]?.name ?? s}</Tag>)}
    {slugs.length > max && <Tag tone="muted">+{slugs.length - max}</Tag>}
  </div>
);
export const DemoBadge = () => <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-200">Demo profile</span>;

type Kind = "like" | "super" | "pass" | "secret";

export function DiscoverCard({ p, compat, mode, onAction, busy }: { p: Profile; compat: Compat; mode: string; onAction: (k: Kind) => void; busy?: boolean }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-10, 10]);
  const likeO = useTransform(x, [20, 120], [0, 1]);
  const passO = useTransform(x, [-120, -20], [1, 0]);
  const [why, setWhy] = useState(false);
  const [dragged, setDragged] = useState(false);

  return (
    <motion.div style={{ x, rotate }} drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.9} dragSnapToOrigin
      onDragStart={() => setDragged(true)}
      onDragEnd={(_, i) => { setTimeout(() => setDragged(false), 50); if (i.offset.x > 130) onAction("like"); else if (i.offset.x < -130) onAction("pass"); }}
      initial={{ opacity: 0, scale: 0.94, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, x: 200, rotate: 12 }}
      whileHover={{ y: -4 }} className="glass glow-border relative mx-auto w-full max-w-md cursor-grab touch-pan-y overflow-hidden rounded-[32px] active:cursor-grabbing">
      <motion.span style={{ opacity: likeO }} className="absolute left-5 top-5 z-10 rotate-[-12deg] rounded-xl border-2 border-emerald-400 px-3 py-1 text-lg font-extrabold text-emerald-400">{mode === "dating" ? "LIKE" : "CONNECT"}</motion.span>
      <motion.span style={{ opacity: passO }} className="absolute right-5 top-5 z-10 rotate-[12deg] rounded-xl border-2 border-rose-400 px-3 py-1 text-lg font-extrabold text-rose-400">PASS</motion.span>

      <div className="relative h-64 overflow-hidden bg-gradient-to-br from-deep/50 via-brand/30 to-rose/40">
        {p.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.avatarUrl} alt={p.fullName} className="pointer-events-none h-full w-full object-cover" draggable={false} />
        ) : (
          <div className="grid h-full place-items-center"><Avatar name={p.fullName} size={120} /></div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
        <div className="absolute bottom-3 right-4"><CompatRing score={compat.score} /></div>
      </div>

      <div className="space-y-3 p-5 pt-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-2xl font-extrabold">{p.fullName}{p.age && mode === "dating" ? `, ${p.age}` : ""}</h3>
            {p.online && <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" title="Online" />}
            {p.isDemo && <DemoBadge />}
          </div>
          <Meta p={p} />
        </div>
        {p.bio && <p className="line-clamp-3 text-sm text-zinc-300">{p.bio}</p>}
        <InterestTags slugs={p.interests} highlight={compat.sharedInterests} />
        {p.slots.length > 0 && (
          <p className="flex items-start gap-1.5 text-xs text-mute"><Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />{p.days.join(", ") || "Flexible days"} · {p.slots.map((s) => s.split(" ")[0]).join(", ")}</p>
        )}
        <button onClick={() => setWhy(!why)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"><Info className="h-3.5 w-3.5" />Why this match?</button>
        <AnimatePresence>
          {why && (
            <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden rounded-2xl bg-white/5 px-4 py-3 text-sm">
              {compat.reasons.length ? compat.reasons.map((r) => <li key={r} className="py-0.5">✓ {r}</li>) : <li>Not many overlaps yet — a chance to meet someone new!</li>}
            </motion.ul>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-center gap-3 pt-2">
          <button disabled={busy} onClick={() => onAction("pass")} aria-label="Pass" className="grid h-14 w-14 place-items-center rounded-full border border-white/15 bg-white/5 text-rose-300 transition hover:scale-110 hover:bg-rose-500/15 disabled:opacity-50"><X className="h-6 w-6" /></button>
          <button disabled={busy} onClick={() => onAction("super")} aria-label="Super Like" className="grid h-12 w-12 place-items-center rounded-full border border-white/15 bg-white/5 text-amber-300 transition hover:scale-110 hover:bg-amber-400/15 disabled:opacity-50"><Star className="h-5 w-5" /></button>
          {mode === "dating" ? (
            <button disabled={busy} onClick={() => onAction("like")} aria-label="Like" className="bg-brand-gradient btn-glow grid h-16 w-16 place-items-center rounded-full transition hover:scale-110 disabled:opacity-50"><Heart className="h-7 w-7 fill-white" /></button>
          ) : (
            <Button disabled={busy} onClick={() => onAction("like")} icon={<Send className="h-4 w-4" />} size="lg">Send Interest</Button>
          )}
          {mode === "dating" && <button disabled={busy} onClick={() => onAction("secret")} aria-label="Secret crush" title="Secret crush — identity hidden until mutual" className="grid h-12 w-12 place-items-center rounded-full border border-white/15 bg-white/5 text-purple-300 transition hover:scale-110 hover:bg-brand/20 disabled:opacity-50"><EyeOff className="h-5 w-5" /></button>}
        </div>
        <Link href={`/profile/${p.id}`} onClick={(e) => dragged && e.preventDefault()} className="block pt-1 text-center text-sm font-semibold text-mute hover:text-white">View full profile →</Link>
        <p className="text-center text-[11px] text-zinc-500 md:hidden">Swipe right to connect · left to pass</p>
      </div>
    </motion.div>
  );
}

export function MiniCard({ p, compat, action, delay = 0 }: { p: Profile; compat?: Compat; action?: React.ReactNode; delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: Math.min(delay, 0.4) }} whileHover={{ y: -4 }}
      className="glass group flex flex-col gap-3 rounded-3xl p-4 transition hover:border-brand/40">
      <Link href={`/profile/${p.id}`} className="flex items-center gap-3">
        <Avatar name={p.fullName} src={p.avatarUrl} size={56} online={p.online} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 truncate font-bold">{p.fullName}{p.isDemo && <DemoBadge />}</p>
          <p className="truncate text-xs text-mute">{[p.branch, p.year && `Year ${p.year}`, p.campus].filter(Boolean).join(" · ")}</p>
        </div>
        {compat && <CompatRing score={compat.score} size={48} />}
      </Link>
      {p.bio && <p className="line-clamp-2 text-sm text-zinc-400">{p.bio}</p>}
      <InterestTags slugs={p.interests} max={4} highlight={compat?.sharedInterests} />
      {compat && compat.reasons[0] && <p className="text-xs text-purple-300">{compat.reasons.slice(0, 2).join(" · ")}</p>}
      {action && <div className="mt-auto flex gap-2 pt-1">{action}</div>}
    </motion.div>
  );
}
