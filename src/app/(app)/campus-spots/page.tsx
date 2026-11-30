"use client";
import { useMemo, useState } from "react";
import { BookOpen, Building2, Coffee, ExternalLink, MapPin, Navigation, Search, TreePine, Utensils } from "lucide-react";
import { Card, EmptyState, ErrorBox, PageHeader, Spinner } from "@/components/common/ui";
import { useAuth } from "@/components/Providers";
import { useFetch } from "@/lib/client";
import { CAMPUSES } from "@/lib/constants";

type Loc = { id: string; name: string; category: string; lat: number; lng: number; address: string; tags: string; distanceKm: number };
const CATS = [
  { id: "", label: "All", icon: MapPin }, { id: "cafe", label: "Cafes", icon: Coffee }, { id: "food", label: "Food Outlets", icon: Utensils },
  { id: "study", label: "Study Spots", icon: BookOpen }, { id: "hangout", label: "Hangout Places", icon: TreePine }, { id: "facility", label: "Campus Facilities", icon: Building2 },
];

export default function CampusSpotsPage() {
  const { user } = useAuth();
  const [campus, setCampus] = useState<string>(user?.campus ?? "Bidholi");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Loc | null>(null);
  const url = useMemo(() => { const p = new URLSearchParams({ campus }); if (cat) p.set("category", cat); if (q.trim()) p.set("q", q.trim()); return `/api/locations?${p}`; }, [campus, cat, q]);
  const { data, error, loading, reload } = useFetch<{ center: { lat: number; lng: number }; items: Loc[]; notice: string | null; attribution: string; total: number }>(url);

  const focus = sel ?? (data ? { lat: data.center.lat, lng: data.center.lng, name: `UPES ${campus} (approximate centre)` } : null);
  const d = sel ? 0.004 : 0.02;
  const map = focus ? `https://www.openstreetmap.org/export/embed.html?bbox=${focus.lng - d},${focus.lat - d},${focus.lng + d},${focus.lat + d}&layer=mapnik&marker=${focus.lat},${focus.lng}` : null;

  return (
    <div>
      <PageHeader title="Campus Spots" subtitle="Real places near UPES, powered by OpenStreetMap." icon={<MapPin className="h-5 w-5" />} />
      <div className="mb-4 flex flex-wrap gap-2">
        {CAMPUSES.map((c) => <button key={c} onClick={() => { setCampus(c); setSel(null); }} className={`rounded-full px-5 py-2 text-sm font-bold transition ${campus === c ? "bg-brand-gradient btn-glow" : "glass text-mute hover:text-white"}`}>{c} campus</button>)}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {CATS.map((c) => <button key={c.id} onClick={() => setCat(c.id)} className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${cat === c.id ? "border-transparent bg-brand-gradient" : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"}`}><c.icon className="h-3.5 w-3.5" />{c.label}</button>)}
      </div>
      <div className="relative mb-6 max-w-md"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" /><input className="field !pl-10" placeholder="Search places…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search places" /></div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 lg:order-2">
          <Card className="sticky top-24 overflow-hidden">
            {map && <iframe key={map} title="Map" src={map} className="h-[360px] w-full border-0 lg:h-[520px]" loading="lazy" />}
            <div className="flex flex-wrap items-center gap-2 p-3 text-xs text-mute">
              <span className="flex-1">{sel ? sel.name : "Showing the approximate campus centre. Select a place to focus it."}</span>
              {focus && <a className="inline-flex items-center gap-1 text-brand" href={`https://www.openstreetmap.org/?mlat=${focus.lat}&mlon=${focus.lng}#map=17/${focus.lat}/${focus.lng}`} target="_blank" rel="noopener noreferrer">Open in OSM <ExternalLink className="h-3 w-3" /></a>}
            </div>
          </Card>
        </div>
        <div className="lg:col-span-2 lg:order-1">
          {loading ? <Spinner label="Loading places from OpenStreetMap…" /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
            <>
              {data?.notice && <div className="mb-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-100">{data.notice}</div>}
              {data?.items.length ? (
                <ul className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
                  {data.items.map((l) => (
                    <li key={l.id}>
                      <button onClick={() => setSel(l)} className={`glass w-full rounded-2xl p-4 text-left transition hover:border-brand/40 ${sel?.id === l.id ? "border-brand/70" : ""}`}>
                        <div className="flex items-start justify-between gap-2"><p className="font-bold">{l.name}</p><span className="shrink-0 text-xs text-mute">{l.distanceKm} km</span></div>
                        <p className="text-xs capitalize text-purple-300">{CATS.find((c) => c.id === l.category)?.label ?? l.category}</p>
                        {l.address && <p className="mt-1 text-xs text-mute">{l.address}</p>}
                        {l.tags && <p className="mt-1 text-xs text-zinc-400">{l.tags}</p>}
                        <a href={`https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand"><Navigation className="h-3.5 w-3.5" />Directions</a>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState icon={<MapPin className="h-7 w-7" />} title="No places found" text={data?.total ? "Nothing matches this filter. Try another category or search." : "No place data is available right now. OpenStreetMap may be temporarily unreachable."} />}
              <p className="mt-3 text-[11px] text-zinc-500">{data?.attribution}. Places are community-mapped within ~2.5 km of the campus centre and may be incomplete or out of date — verify before you go.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
