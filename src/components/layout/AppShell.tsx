"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell, Compass, Home, Heart, LogOut, MapPin, Menu, MessageCircle, Search, Settings, Sparkles, UserRound, X, Users, MailWarning, Pencil,
} from "lucide-react";
import { Avatar, Button, Logo, Spinner } from "@/components/common/ui";
import { useAuth, useToast } from "@/components/Providers";
import { call, useFetch } from "@/lib/client";

const NAV = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/matches", label: "Matches", icon: Heart },
  { href: "/chat", label: "Chat", icon: MessageCircle },
  { href: "/bestie", label: "Bestie", icon: Sparkles },
  { href: "/explore", label: "Explore", icon: Users },
  { href: "/campus-spots", label: "Campus Spots", icon: MapPin },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
];
const MOBILE = ["/dashboard", "/discover", "/chat", "/bestie"];
const MATCH_PATHS = ["/matches", "/likes-you", "/secret-crush", "/mystery"];

function isActive(path: string, href: string) {
  if (href === "/matches") return MATCH_PATHS.some((p) => path.startsWith(p));
  return path === href || path.startsWith(href + "/");
}

export default function AppShell({ children }: { children: ReactNode }) {
  const { user, loading, logout, refresh } = useAuth();
  const toast = useToast();
  const path = usePathname();
  const router = useRouter();
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState("");
  const [verifyLink, setVerifyLink] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const unread = useFetch<{ unread: number }>(user ? "/api/notifications?count=1" : null, { interval: 12000 });

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(`/login?next=${encodeURIComponent(path)}`);
    else if (!user.onboarded) router.replace("/onboarding");
  }, [user, loading, router, path]);
  useEffect(() => { setDrawer(false); setMenu(false); }, [path]);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  if (loading || !user || !user.onboarded) return <div className="grid min-h-screen place-items-center"><Spinner label="Loading your campus…" /></div>;

  const count = unread.data?.unread ?? 0;
  const resend = async () => {
    try {
      const r = await call<{ devLink?: string; emailSent?: boolean; already?: boolean }>("/api/auth/verify", "PUT");
      if (r.already) { await refresh(); return; }
      if (r.devLink) setVerifyLink(r.devLink);
      toast(r.emailSent ? "Verification email sent" : "Email delivery isn't configured on this server");
    } catch (e) { toast((e as Error).message, "err"); }
  };

  const NavLinks = ({ onClick }: { onClick?: () => void }) => (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {NAV.map((n) => {
        const active = isActive(path, n.href);
        return (
          <Link key={n.href} href={n.href} onClick={onClick} aria-current={active ? "page" : undefined}
            className={`group relative flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${active ? "text-white" : "text-mute hover:bg-white/5 hover:text-white"}`}>
            {active && <motion.span layoutId="nav-pill" className="bg-brand-gradient/20 absolute inset-0 rounded-2xl border border-brand/40 bg-brand/15" />}
            <n.icon className={`relative h-[18px] w-[18px] ${active ? "text-brand" : ""}`} />
            <span className="relative">{n.label}</span>
            {n.href === "/notifications" && count > 0 && <span className="relative ml-auto rounded-full bg-rose px-1.5 text-[11px] font-bold">{count}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="bg-aurora min-h-screen">
      {/* Topbar */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-ink/70 backdrop-blur-xl">
        <div className="flex h-16 items-center gap-3 px-4 lg:px-6">
          <button className="rounded-xl p-2 hover:bg-white/10 lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <div className="lg:w-60"><Logo size="sm" /></div>
          <form className="relative mx-auto hidden max-w-md flex-1 sm:block" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/explore?q=${encodeURIComponent(q.trim())}`); }}>
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
            <input className="field !rounded-full !py-2 !pl-10" placeholder="Search students, interests, skills…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
          </form>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/explore" className="rounded-xl p-2 hover:bg-white/10 sm:hidden" aria-label="Search"><Search className="h-5 w-5" /></Link>
            <Link href="/notifications" className="relative rounded-xl p-2 hover:bg-white/10" aria-label={`Notifications (${count} unread)`}>
              <Bell className="h-5 w-5" />
              {count > 0 && <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose px-1 text-[10px] font-bold">{count > 9 ? "9+" : count}</span>}
            </Link>
            <div className="relative" ref={menuRef}>
              <button onClick={() => setMenu((m) => !m)} aria-haspopup="menu" aria-expanded={menu} aria-label="Profile menu" className="rounded-full">
                <Avatar name={user.fullName} src={user.hasAvatar ? `/api/avatar/${user.id}?v=${user.avatarVersion}` : null} size={36} />
              </button>
              <AnimatePresence>
                {menu && (
                  <motion.div initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} role="menu"
                    className="glass absolute right-0 mt-2 w-56 rounded-2xl bg-card p-2">
                    <div className="border-b border-white/10 px-3 pb-2 pt-1"><p className="truncate text-sm font-bold">{user.fullName}</p><p className="truncate text-xs text-mute">{user.email}</p></div>
                    <Link href="/me" className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-white/5"><UserRound className="h-4 w-4" />My Profile</Link>
                    <Link href="/me/edit" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-white/5"><Pencil className="h-4 w-4" />Edit Profile</Link>
                    <Link href="/settings" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-white/5"><Settings className="h-4 w-4" />Settings</Link>
                    <button onClick={logout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10"><LogOut className="h-4 w-4" />Log out</button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside className="fixed bottom-0 left-0 top-16 hidden w-64 overflow-y-auto border-r border-white/10 bg-ink2/50 p-4 backdrop-blur-xl lg:block">
        <NavLinks />
        <div className="glass mt-6 rounded-2xl p-4 text-xs text-mute">
          <p className="font-semibold text-white">UPES Dehradun</p>
          <p className="mt-1">{user.campus ? `${user.campus} campus` : "Campus not set"}</p>
        </div>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.div className="fixed bottom-0 left-0 top-0 z-50 w-72 border-r border-white/10 bg-ink2 p-4 lg:hidden" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: "spring", damping: 28, stiffness: 280 }}>
              <div className="mb-4 flex items-center justify-between"><Logo size="sm" /><button onClick={() => setDrawer(false)} aria-label="Close menu" className="rounded-xl p-2 hover:bg-white/10"><X className="h-5 w-5" /></button></div>
              <NavLinks onClick={() => setDrawer(false)} />
              <div className="mt-4 border-t border-white/10 pt-4">
                <Link href="/me" className="flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-semibold text-mute hover:bg-white/5"><UserRound className="h-[18px] w-[18px]" />My Profile</Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-ink/90 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Quick navigation">
        {MOBILE.map((h) => {
          const n = NAV.find((x) => x.href === h)!; const active = isActive(path, h);
          return (
            <Link key={h} href={h} className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${active ? "text-brand" : "text-mute"}`}>
              <n.icon className="h-5 w-5" />{n.label}
            </Link>
          );
        })}
        <Link href="/matches" className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${isActive(path, "/matches") ? "text-brand" : "text-mute"}`}><Heart className="h-5 w-5" />Matches</Link>
        <button onClick={() => setDrawer(true)} className="flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold text-mute"><Menu className="h-5 w-5" />More</button>
      </nav>

      <main className="min-h-screen px-4 pb-28 pt-24 lg:pb-10 lg:pl-72 lg:pr-8">
        <div className="mx-auto max-w-6xl">
          {!user.emailVerified && (
            <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
              <MailWarning className="h-5 w-5 shrink-0" />
              <span className="flex-1">Your email isn&apos;t verified yet. Verify to unlock Dating mode and build trust on campus.</span>
              <Button size="sm" variant="outline" onClick={resend}>Resend link</Button>
              {verifyLink && <a href={verifyLink} className="w-full break-all text-xs underline">Dev mode (email not configured) — click to verify: {verifyLink}</a>}
            </div>
          )}
          <motion.div key={path} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>{children}</motion.div>
        </div>
      </main>
    </div>
  );
}
