"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { Compass, Lock, RefreshCw, SlidersHorizontal } from "lucide-react";
import { Button, EmptyState, ErrorBox, LinkButton, Modal, PageHeader, Spinner, Tag } from "@/components/common/ui";
import { DiscoverCard } from "@/components/cards/ProfileCards";
import { useInteract } from "@/components/cards/useInteract";
import { useAuth } from "@/components/Providers";
import { useFetch, type DiscoverProfile } from "@/lib/client";
import { BRANCHES, CAMPUSES, DAYS, INTERESTS, MODES, YEARS } from "@/lib/constants";

export default function DiscoverPage() {
  const { user } = useAuth();
  const adult = (user?.age ?? 0) >= 18 && !!user?.emailVerified;
  const [mode, setMode] = useState<string>("friendship");
  const [showFilters, setShowFilters] = useState(false);
  const [flt, setFlt] = useState({ campus: "", branch: "", year: "", day: "", interests: [] as string[] });
  const [skipped, setSkipped] = useState<string[]>([]);

  const url = useMemo(() => {
    const p = new URLSearchParams({ mode });
    if (flt.campus) p.set("campus", flt.campus);
    if (flt.branch) p.set("branch", flt.branch);
    if (flt.year) p.set("year", flt.year);
    if (flt.day) p.set("day", flt.day);
    if (flt.interests.length) p.set("interests", flt.interests.join(","));
    return `/api/discover?${p}`;
  }, [mode, flt]);
  const { data, error, loading, reload } = useFetch<{ profiles: DiscoverProfile[] }>(url);
  const { act, busy, matchedName, clearMatch } = useInteract();

  const queue = (data?.profiles ?? []).filter((p) => !skipped.includes(p.id));
  const current = queue[0];
  const act1 = async (kind: "like" | "super" | "pass" | "secret") => {
    if (!current) return;
    const ok = await act(current.id, mode, kind, current.fullName);
    if (ok && kind !== "secret") setSkipped((s) => [...s, current.id]);
    if (ok && kind === "secret") setSkipped((s) => [...s, current.id]);
  };
  const activeFilters = Object.values(flt).flat().filter(Boolean).length;

  return (
    <div>
      <PageHeader title="Discover" subtitle="Find people who match your vibe." icon={<Compass className="h-5 w-5" />}
        action={<Button variant="outline" size="sm" icon={<SlidersHorizontal className="h-4 w-4" />} onClick={() => setShowFilters(!showFilters)}>Filters{activeFilters ? ` (${activeFilters})` : ""}</Button>} />

      <div className="glass mx-auto mb-6 grid max-w-xl grid-cols-3 gap-1 rounded-full p-1" role="tablist">
        {MODES.map((m) => {
          const locked = m.id === "dating" && !adult;
          return (
            <button key={m.id} role="tab" aria-selected={mode === m.id} onClick={() => { setMode(m.id); setSkipped([]); }}
              className={`relative rounded-full px-3 py-2.5 text-sm font-bold transition ${mode === m.id ? "bg-brand-gradient btn-glow text-white" : "text-mute hover:text-white"}`}>
              {m.emoji} {m.label}{locked && <Lock className="ml-1 inline h-3 w-3" />}
            </button>
          );
        })}
      </div>

      {showFilters && (
        <div className="glass mb-6 space-y-4 rounded-3xl p-5">
          <div className="grid gap-3 sm:grid-cols-4">
            <select className="field" value={flt.campus} onChange={(e) => setFlt({ ...flt, campus: e.target.value })} aria-label="Campus"><option value="">Any campus</option>{CAMPUSES.map((c) => <option key={c}>{c}</option>)}</select>
            <select className="field" value={flt.branch} onChange={(e) => setFlt({ ...flt, branch: e.target.value })} aria-label="Branch"><option value="">Any branch</option>{BRANCHES.map((c) => <option key={c}>{c}</option>)}</select>
            <select className="field" value={flt.year} onChange={(e) => setFlt({ ...flt, year: e.target.value })} aria-label="Year"><option value="">Any year</option>{YEARS.map((y) => <option key={y} value={y}>Year {y}</option>)}</select>
            <select className="field" value={flt.day} onChange={(e) => setFlt({ ...flt, day: e.target.value })} aria-label="Availability"><option value="">Any day</option>{DAYS.map((d) => <option key={d}>{d}</option>)}</select>
          </div>
          <div className="flex flex-wrap gap-2">
            {INTERESTS.map((i) => <Tag key={i.slug} active={flt.interests.includes(i.slug)} onClick={() => setFlt({ ...flt, interests: flt.interests.includes(i.slug) ? flt.interests.filter((x) => x !== i.slug) : [...flt.interests, i.slug] })}>{i.emoji} {i.name}</Tag>)}
          </div>
          <Button variant="ghost" size="sm" onClick={() => setFlt({ campus: "", branch: "", year: "", day: "", interests: [] })}>Clear filters</Button>
        </div>
      )}

      {error ? (
        error.toLowerCase().includes("dating") || error.toLowerCase().includes("verify") ? (
          <EmptyState icon={<Lock className="h-7 w-7" />} title="Dating mode is locked" text={error} action={<div className="flex gap-2"><Button onClick={() => setMode("friendship")}>Try Friendship</Button></div>} />
        ) : <ErrorBox message={error} onRetry={reload} />
      ) : loading ? <Spinner label="Finding your people…" /> : current ? (
        <div>
          <p className="mb-3 text-center text-xs text-mute">{queue.length} profile{queue.length > 1 ? "s" : ""} to explore</p>
          <AnimatePresence mode="wait"><DiscoverCard key={current.id} p={current} compat={current.compat} mode={mode} busy={busy} onAction={act1} /></AnimatePresence>
        </div>
      ) : (
        <EmptyState icon={<Compass className="h-7 w-7" />} title="You're all caught up"
          text={activeFilters ? "No profiles match these filters. Try loosening them." : "No more profiles in this mode right now. New students join often — check back soon, or explore by interest."}
          action={<div className="flex flex-wrap justify-center gap-2"><Button variant="outline" icon={<RefreshCw className="h-4 w-4" />} onClick={() => { setSkipped([]); reload(); }}>Refresh</Button><LinkButton href="/explore">Explore interests</LinkButton></div>} />
      )}

      <Modal open={!!matchedName} onClose={clearMatch} title="It's a match! 🎉">
        <p className="text-sm text-zinc-300">You and <b>{matchedName}</b> both showed interest. Start the conversation!</p>
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={clearMatch}>Keep discovering</Button><Link href="/matches" className="bg-brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold">View matches</Link></div>
      </Modal>
    </div>
  );
}
