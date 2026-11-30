import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { campusLocations } from "@/db/schema";
import { authed, json, rateLimit } from "@/lib/server";
import { CAMPUS_COORDS } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const RADIUS = 2500;
const CATS: Record<string, { key: string; values: string[] }[]> = {
  cafe: [{ key: "amenity", values: ["cafe"] }],
  food: [{ key: "amenity", values: ["restaurant", "fast_food", "food_court", "ice_cream"] }, { key: "shop", values: ["bakery", "sweets"] }],
  study: [{ key: "amenity", values: ["library", "coworking_space"] }],
  hangout: [{ key: "leisure", values: ["park", "garden", "pitch", "sports_centre", "playground"] }, { key: "tourism", values: ["viewpoint", "attraction"] }, { key: "amenity", values: ["cinema"] }],
  facility: [{ key: "amenity", values: ["hospital", "clinic", "pharmacy", "atm", "bank", "bus_station", "fuel", "post_office", "police"] }, { key: "shop", values: ["supermarket", "convenience"] }],
};

function categorize(tags: Record<string, string>): string | null {
  for (const [cat, rules] of Object.entries(CATS))
    for (const r of rules) if (tags[r.key] && r.values.includes(tags[r.key])) return cat;
  return null;
}

async function refresh(campus: string) {
  const c = CAMPUS_COORDS[campus];
  const parts = Object.values(CATS).flat().map((r) => `nwr(around:${RADIUS},${c.lat},${c.lng})["${r.key}"~"^(${r.values.join("|")})$"]["name"];`);
  const q = `[out:json][timeout:20];(${parts.join("")});out center 400;`;
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "CampusCupid/1.0" },
    body: "data=" + encodeURIComponent(q), signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error("overpass " + res.status);
  const data = (await res.json()) as { elements: { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[] };
  const rows = data.elements.flatMap((e) => {
    const tags = e.tags ?? {}; const cat = categorize(tags);
    const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
    if (!cat || !tags.name || lat === undefined || lng === undefined) return [];
    const address = [tags["addr:housename"], tags["addr:street"], tags["addr:suburb"], tags["addr:city"]].filter(Boolean).join(", ");
    return [{ osmId: `${e.type}/${e.id}`, name: tags.name, category: cat, campus, lat, lng, address,
      tags: [tags.cuisine, tags.opening_hours && `Hours: ${tags.opening_hours}`, tags.phone && `Phone: ${tags.phone}`].filter(Boolean).join(" · "), fetchedAt: new Date() }];
  });
  for (let i = 0; i < rows.length; i += 100) {
    await db.insert(campusLocations).values(rows.slice(i, i + 100)).onConflictDoUpdate({
      target: [campusLocations.osmId, campusLocations.campus],
      set: { name: sql`excluded.name`, lat: sql`excluded.lat`, lng: sql`excluded.lng`, address: sql`excluded.address`, tags: sql`excluded.tags`, fetchedAt: new Date() },
    });
  }
  return rows.length;
}

export const GET = authed(async (req, _c, user) => {
  rateLimit(`loc:${user.id}`, 60, 60_000);
  const sp = new URL(req.url).searchParams;
  const campus = sp.get("campus") && CAMPUS_COORDS[sp.get("campus")!] ? sp.get("campus")! : user.campus && CAMPUS_COORDS[user.campus] ? user.campus : "Bidholi";
  const cat = sp.get("category");
  const q = (sp.get("q") || "").toLowerCase();

  const fresh = await db.select().from(campusLocations)
    .where(and(eq(campusLocations.campus, campus), gt(campusLocations.fetchedAt, new Date(Date.now() - 7 * 86400_000)))).limit(1);
  let notice: string | null = null;
  if (!fresh.length) {
    try { await refresh(campus); } catch { notice = "Live OpenStreetMap data couldn't be loaded right now. Showing previously saved places, if any."; }
  }
  const rows = await db.select().from(campusLocations).where(eq(campusLocations.campus, campus));
  const c = CAMPUS_COORDS[campus];
  const dist = (r: { lat: number; lng: number }) => Math.hypot((r.lat - c.lat) * 111, (r.lng - c.lng) * 96);
  const items = rows.filter((r) => (!cat || r.category === cat) && (!q || (r.name + r.address + r.tags).toLowerCase().includes(q)))
    .map((r) => ({ ...r, distanceKm: Math.round(dist(r) * 10) / 10 })).sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 150);
  return json({ campus, center: c, radiusM: RADIUS, items, notice, attribution: "© OpenStreetMap contributors", total: rows.length });
});
