type P = {
  interests: string[]; hobbies: string[]; branch: string | null; year: number | null; campus: string | null;
  modes: string[]; days: string[]; slots: string[];
};

export type Compatibility = { score: number; reasons: string[]; sharedInterests: string[] };

const norm = (s: string) => s.trim().toLowerCase();
const inter = (a: string[], b: string[]) => {
  const sb = new Set(b.map(norm));
  return [...new Set(a.map(norm))].filter((x) => sb.has(x));
};

/**
 * Weighted compatibility (0-100). Weights total 100:
 * interests 35 · hobbies 8 · campus 12 · branch 10 (mode-adjusted) · year 8 · connection mode 12 · availability 15
 */
export function compatibility(a: P, b: P, mode: string): Compatibility {
  const reasons: string[] = [];
  let score = 0;

  const shared = inter(a.interests, b.interests);
  const denom = Math.max(3, Math.min(a.interests.length, b.interests.length));
  score += Math.min(1, shared.length / denom) * 35;
  if (shared.length) reasons.push(`${shared.length} shared interest${shared.length > 1 ? "s" : ""}`);

  const sh = inter(a.hobbies, b.hobbies);
  score += Math.min(1, sh.length / 2) * 8;
  if (sh.length) reasons.push(`Common hobbies: ${sh.slice(0, 3).join(", ")}`);

  if (a.campus && a.campus === b.campus) { score += 12; reasons.push(`Same campus (${a.campus})`); }

  const branchW = mode === "study" ? 14 : mode === "dating" ? 5 : 10;
  if (a.branch && a.branch === b.branch) {
    score += branchW; reasons.push(mode === "study" ? "Same branch — great for study sessions" : "Same academic branch");
  } else if (mode === "friendship" || mode === "dating") {
    score += 2; // cross-branch mixing is encouraged
  }

  if (a.year && b.year) {
    const d = Math.abs(a.year - b.year);
    if (d === 0) { score += 8; reasons.push("Same academic year"); }
    else if (d === 1) { score += 4; reasons.push("Adjacent academic year"); }
  }

  if (a.modes.includes(mode) && b.modes.includes(mode)) { score += 12; reasons.push("Both open to this connection mode"); }

  const days = inter(a.days, b.days), slots = inter(a.slots, b.slots);
  const dayPart = a.days.length && b.days.length ? Math.min(1, days.length / 3) * 7 : 0;
  const slotPart = a.slots.length && b.slots.length ? Math.min(1, slots.length / 2) * 8 : 0;
  score += dayPart + slotPart;
  if (days.length && slots.length) reasons.push("Similar free time");

  return { score: Math.round(Math.min(100, score)), reasons, sharedInterests: shared };
}
