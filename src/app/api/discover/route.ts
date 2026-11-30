import { authed, json, loadProfiles } from "@/lib/server";
import { discoverRows } from "@/lib/discovery";
import { compatibility } from "@/lib/matching";
import { MODE_IDS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const GET = authed(async (req, _c, user) => {
  const sp = new URL(req.url).searchParams;
  const modeParam = sp.get("mode");
  const mode = modeParam && (MODE_IDS as readonly string[]).includes(modeParam) ? modeParam : null;
  const explore = sp.get("explore") === "1";
  const campus = sp.get("campus"), branch = sp.get("branch"), year = Number(sp.get("year")) || null;
  const ints = (sp.get("interests") || "").split(",").filter(Boolean);
  const day = sp.get("day");
  const q = (sp.get("q") || "").trim().toLowerCase();

  const rows = await discoverRows(user, mode, { includeActed: explore });
  const filtered = rows.filter((r) =>
    (!campus || r.campus === campus) && (!branch || r.branch === branch) && (!year || r.year === year) &&
    (!day || r.days.includes(day)));
  const ids = filtered.slice(0, 400).map((r) => r.id);
  const map = await loadProfiles([user.id, ...ids]);
  const me = map.get(user.id)!;
  const cmpMode = mode ?? "friendship";
  const out = ids.map((id) => map.get(id)!).filter(Boolean)
    .filter((p) => !ints.length || ints.some((i) => p.interests.includes(i)))
    .filter((p) => !q || [p.fullName, p.branch, p.bio, ...p.interests, ...p.hobbies, ...p.skills].join(" ").toLowerCase().includes(q))
    .map((p) => ({ ...p, compat: compatibility(me, p, cmpMode) }))
    .sort((a, b) => b.compat.score - a.compat.score)
    .slice(0, 60);
  return json({ profiles: out, mode });
});
