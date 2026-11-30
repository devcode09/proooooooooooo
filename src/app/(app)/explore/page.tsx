"use client";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, Send, Users } from "lucide-react";
import { Button, EmptyState, ErrorBox, PageHeader, Spinner } from "@/components/common/ui";
import { MiniCard } from "@/components/cards/ProfileCards";
import { useInteract } from "@/components/cards/useInteract";
import { useFetch, type DiscoverProfile } from "@/lib/client";
import { INTERESTS } from "@/lib/constants";

function Explore() {
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [sel, setSel] = useState<string[]>([]);
  const [catSearch, setCatSearch] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const url = useMemo(() => { const p = new URLSearchParams({ explore: "1" }); if (q.trim()) p.set("q", q.trim()); if (sel.length) p.set("interests", sel.join(",")); return `/api/discover?${p}`; }, [q, sel]);
  const { data, error, loading, reload } = useFetch<{ profiles: DiscoverProfile[] }>(url);
  const { act, busy } = useInteract();
  const cats = INTERESTS.filter((i) => i.name.toLowerCase().includes(catSearch.toLowerCase()));

  return (
    <div>
      <PageHeader title="Explore" subtitle="Dive into interests and meet people who share them." icon={<Users className="h-5 w-5" />} />
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <div className="relative"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" /><input className="field !pl-10" placeholder="Search people, skills, branch…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" /></div>
        <div className="relative"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" /><input className="field !pl-10" placeholder="Search interest categories…" value={catSearch} onChange={(e) => setCatSearch(e.target.value)} aria-label="Search interests" /></div>
      </div>
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cats.map((c, i) => {
          const on = sel.includes(c.slug);
          return (
            <motion.button key={c.slug} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.025 }} whileHover={{ y: -4, scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={() => setSel(on ? sel.filter((x) => x !== c.slug) : [...sel, c.slug])} aria-pressed={on}
              className={`rounded-3xl border p-4 text-left transition ${on ? "bg-brand-gradient btn-glow border-transparent" : "glass hover:border-brand/40"}`}>
              <span className="text-3xl">{c.emoji}</span><p className="mt-2 text-sm font-bold">{c.name}</p>
            </motion.button>
          );
        })}
        {!cats.length && <p className="col-span-full text-sm text-mute">No categories match “{catSearch}”.</p>}
      </div>

      <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">{sel.length ? `People into ${sel.map((s) => INTERESTS.find((i) => i.slug === s)?.name).join(", ")}` : "Compatible people"}</h2>{sel.length > 0 && <button onClick={() => setSel([])} className="text-xs text-brand">Clear</button>}</div>
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading ? <Spinner /> : data?.profiles.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.profiles.map((p, i) => (
            <MiniCard key={p.id} p={p} compat={p.compat} delay={i * 0.03} action={<>
              <Button size="sm" loading={busy} disabled={sent.includes(p.id)} icon={<Send className="h-4 w-4" />}
                onClick={async () => { const m = p.modes.includes("friendship") ? "friendship" : p.modes.includes("study") ? "study" : null; if (!m) return; if (await act(p.id, m, "like", p.fullName)) setSent((s) => [...s, p.id]); }}>
                {sent.includes(p.id) ? "Request sent" : "Connect"}</Button>
              <Link href={`/profile/${p.id}`} className="inline-flex items-center rounded-full bg-white/5 px-4 py-2 text-sm font-semibold hover:bg-white/10">View</Link>
            </>} />
          ))}
        </div>
      ) : <EmptyState icon={<Users className="h-7 w-7" />} title="No one found" text="Try different categories or a broader search. New students join often!" />}
    </div>
  );
}
export default function ExplorePage() { return <Suspense><Explore /></Suspense>; }
