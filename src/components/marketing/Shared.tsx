"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, UserRound, X } from "lucide-react";
import { Logo, LinkButton } from "@/components/common/ui";
import { useAuth } from "@/components/Providers";

export const TEAM = [
  { name: "Abhay", sap: "590033632" },
  { name: "Sagar", sap: "590032369" },
  { name: "Advik", sap: "590033401" },
  { name: "Vansh", sap: "590036995" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 20);
    h(); window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, []);
  const links = [["Home", "/"], ["About", "/about"], ["Features", "/#features"], ["How It Works", "/#how"], ["Our Team", "/about#team"]];
  return (
    <motion.header initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5 }}
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled || open ? "border-b border-white/10 bg-ink/70 backdrop-blur-xl" : "border-b border-transparent bg-transparent"}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {links.map(([l, h]) => <Link key={l} href={h} className="rounded-full px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white">{l}</Link>)}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {user ? <LinkButton href="/dashboard" size="sm"><UserRound className="h-4 w-4" />Open app</LinkButton> : <>
            <Link href="/login" className="rounded-full px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-white/5">Login</Link>
            <LinkButton href="/register" size="sm">Get Started</LinkButton></>}
        </div>
        <button className="rounded-xl p-2 hover:bg-white/10 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>{open ? <X /> : <Menu />}</button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden lg:hidden">
            <div className="flex flex-col gap-1 px-4 pb-5">
              {links.map(([l, h]) => <Link key={l} href={h} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 font-medium hover:bg-white/5">{l}</Link>)}
              <div className="mt-2 grid grid-cols-2 gap-2">{user ? <LinkButton href="/dashboard" className="col-span-2">Open app</LinkButton> : <><LinkButton href="/login" variant="outline">Login</LinkButton><LinkButton href="/register">Get Started</LinkButton></>}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-ink2/60">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2"><Logo /><p className="mt-3 max-w-sm text-sm text-mute">Find Your Campus People ❤️ — friendships, study partners, teammates and meaningful connections at UPES Dehradun.</p></div>
        <div><p className="mb-3 text-sm font-bold">Product</p><ul className="space-y-2 text-sm text-mute"><li><Link href="/#features" className="hover:text-white">Features</Link></li><li><Link href="/#how" className="hover:text-white">How it works</Link></li><li><Link href="/register" className="hover:text-white">Get started</Link></li><li><Link href="/login" className="hover:text-white">Login</Link></li></ul></div>
        <div><p className="mb-3 text-sm font-bold">Company</p><ul className="space-y-2 text-sm text-mute"><li><Link href="/about" className="hover:text-white">About us</Link></li><li><Link href="/about#team" className="hover:text-white">Our team</Link></li><li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li><li><Link href="/terms" className="hover:text-white">Terms & Conditions</Link></li></ul></div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-zinc-500">© {new Date().getFullYear()} CampusCupid. Built for UPES Dehradun · Bidholi & Kandoli. Not officially affiliated with UPES.</div>
    </footer>
  );
}

export function TeamGrid() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {TEAM.map((m, i) => (
        <motion.div key={m.sap} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ delay: i * 0.1, duration: 0.5 }}
          whileHover={{ y: -8, rotateX: 4, rotateY: -4 }} style={{ transformPerspective: 800 }}
          className="glass glow-border group relative overflow-hidden rounded-3xl p-7 text-center transition-shadow hover:shadow-[0_20px_60px_-15px_rgba(168,85,247,0.5)]">
          <div className="bg-brand-gradient absolute -top-16 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full opacity-0 blur-3xl transition group-hover:opacity-40" />
          <div className="relative mx-auto grid h-28 w-28 place-items-center rounded-full border border-white/15 bg-gradient-to-br from-deep/40 to-rose/30 shadow-[0_0_40px_-8px_rgba(168,85,247,0.6)]">
            <UserRound className="h-12 w-12 text-white/70" aria-hidden />
          </div>
          <h3 className="relative mt-5 text-xl font-extrabold">{m.name}</h3>
          <p className="relative mt-1 text-sm text-mute">SAP ID</p>
          <p className="relative font-mono text-sm font-semibold tracking-wider text-purple-200">{m.sap}</p>
        </motion.div>
      ))}
    </div>
  );
}
