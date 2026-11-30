"use client";
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useInView } from "framer-motion";
import { Heart, Loader2, X } from "lucide-react";
import Link from "next/link";

export function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const s = size === "lg" ? "h-11 w-11 text-xl" : size === "sm" ? "h-8 w-8 text-sm" : "h-9 w-9";
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 font-extrabold tracking-tight">
      <span className={`bg-brand-gradient btn-glow grid place-items-center rounded-xl ${s}`}><Heart className="h-1/2 w-1/2 fill-white text-white" /></span>
      <span className={size === "lg" ? "text-2xl" : "text-lg"}>Campus<span className="text-gradient">Cupid</span></span>
    </Link>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "outline" | "danger"; size?: "sm" | "md" | "lg"; loading?: boolean; icon?: ReactNode;
};
export function Button({ variant = "primary", size = "md", loading, icon, children, className = "", disabled, ...rest }: BtnProps) {
  const v = {
    primary: "bg-brand-gradient btn-glow text-white",
    ghost: "bg-white/5 text-white hover:bg-white/10",
    outline: "border border-white/15 text-white hover:bg-white/5",
    danger: "bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25",
  }[variant];
  const sz = { sm: "px-3.5 py-2 text-sm", md: "px-5 py-2.5 text-sm", lg: "px-7 py-3.5 text-base" }[size];
  return (
    <button {...rest} disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${v} ${sz} ${className}`}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}{children}
    </button>
  );
}
export function LinkButton({ href, children, variant = "primary", size = "md", className = "" }: { href: string; children: ReactNode; variant?: "primary" | "outline" | "ghost"; size?: "sm" | "md" | "lg"; className?: string }) {
  const v = { primary: "bg-brand-gradient btn-glow text-white", outline: "border border-white/15 hover:bg-white/5", ghost: "bg-white/5 hover:bg-white/10" }[variant];
  const sz = { sm: "px-3.5 py-2 text-sm", md: "px-5 py-2.5 text-sm", lg: "px-7 py-3.5 text-base" }[size];
  return <Link href={href} className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.97] ${v} ${sz} ${className}`}>{children}</Link>;
}

export function Card({ children, className = "", glow = false }: { children: ReactNode; className?: string; glow?: boolean }) {
  return <div className={`glass rounded-3xl ${glow ? "glow-border" : ""} ${className}`}>{children}</div>;
}

export function Tag({ children, active, onClick, tone = "purple" }: { children: ReactNode; active?: boolean; onClick?: () => void; tone?: "purple" | "pink" | "muted" }) {
  const tones = { purple: "border-brand/30 bg-brand/10 text-purple-200", pink: "border-rose/30 bg-rose/10 text-pink-200", muted: "border-white/10 bg-white/5 text-zinc-300" };
  const cls = active ? "border-transparent bg-brand-gradient text-white" : tones[tone];
  const base = `inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition ${cls}`;
  return onClick ? <button type="button" onClick={onClick} className={`${base} hover:scale-105`}>{children}</button> : <span className={base}>{children}</span>;
}

export function Avatar({ name, src, size = 48, online }: { name: string; src?: string | null; size?: number; online?: boolean }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} loading="lazy" className="h-full w-full rounded-full object-cover ring-2 ring-white/10" />
      ) : (
        <span className="bg-brand-gradient grid h-full w-full place-items-center rounded-full font-bold ring-2 ring-white/10" style={{ fontSize: size * 0.36 }}>{initials}</span>
      )}
      {online !== undefined && <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-ink ${online ? "bg-emerald-400" : "bg-zinc-600"}`} />}
    </span>
  );
}

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return <div className="flex flex-col items-center justify-center gap-3 py-16 text-mute" role="status"><Loader2 className="h-7 w-7 animate-spin text-brand" /><span className="text-sm">{label}</span></div>;
}
export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-14 text-center">
      <div className="bg-brand-gradient/20 mb-4 grid h-16 w-16 place-items-center rounded-2xl border border-white/10 bg-brand/10 text-brand">{icon}</div>
      <h3 className="text-lg font-bold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-mute">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200" role="alert">
      {message} {onRetry && <button onClick={onRetry} className="ml-2 underline">Retry</button>}
    </div>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] grid place-items-center bg-black/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.97 }}
            className="glass glow-border max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">{title}</h3>
              <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-mute hover:bg-white/10"><X className="h-5 w-5" /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Counter({ value, className = "" }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 1.1, ease: "easeOut", onUpdate: (v) => setShown(Math.round(v)) });
    return () => c.stop();
  }, [inView, value]);
  return <span ref={ref} className={className}>{shown}</span>;
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl p-3 hover:bg-white/[0.03]">
      <span><span className="block text-sm font-medium">{label}</span>{hint && <span className="block text-xs text-mute">{hint}</span>}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-brand-gradient" : "bg-white/15"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </label>
  );
}

export function Field({ label, error, children, hint }: { label: string; error?: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-zinc-200">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-mute">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-rose-400" role="alert">{error}</span>}
    </label>
  );
}

export function PageHeader({ title, subtitle, action, icon }: { title: string; subtitle?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-center gap-3">
        {icon && <span className="bg-brand-gradient grid h-11 w-11 place-items-center rounded-2xl">{icon}</span>}
        <div><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>{subtitle && <p className="mt-0.5 text-sm text-mute">{subtitle}</p>}</div>
      </div>
      {action}
    </div>
  );
}

export function Particles({ count = 18 }: { count?: number }) {
  const [items, setItems] = useState<{ l: number; s: number; d: number; delay: number }[]>([]);
  useEffect(() => {
    setItems(Array.from({ length: count }, () => ({ l: Math.random() * 100, s: 4 + Math.random() * 8, d: 12 + Math.random() * 14, delay: -Math.random() * 20 })));
  }, [count]);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {items.map((p, i) => <span key={i} className="particle" style={{ left: `${p.l}%`, width: p.s, height: p.s, animationDuration: `${p.d}s`, animationDelay: `${p.delay}s` }} />)}
    </div>
  );
}
