export const CAMPUSES = ["Bidholi", "Kandoli"] as const;
export const BRANCHES = [
  "Computer Science (CSE)", "Information Technology", "AI & Machine Learning", "Cyber Security",
  "Data Science", "Electrical", "Electronics", "Mechanical", "Civil", "Chemical",
  "Petroleum / Energy", "Aerospace", "Automotive", "Law", "Business / Management",
  "Design", "Liberal Studies", "Media & Communication", "Other",
] as const;
export const YEARS = [1, 2, 3, 4, 5] as const;
export const MODES = [
  { id: "dating", label: "Dating", emoji: "❤️", color: "from-pink-500 to-rose-500" },
  { id: "friendship", label: "Friendship", emoji: "💜", color: "from-purple-500 to-fuchsia-500" },
  { id: "study", label: "Study Buddy", emoji: "📚", color: "from-violet-500 to-indigo-500" },
] as const;
export type ModeId = (typeof MODES)[number]["id"];
export const MODE_IDS = ["dating", "friendship", "study"] as const;

export const INTERESTS: { slug: string; name: string; emoji: string }[] = [
  { slug: "coding", name: "Coding", emoji: "💻" },
  { slug: "gym", name: "Gym", emoji: "🏋️" },
  { slug: "music", name: "Music", emoji: "🎵" },
  { slug: "anime", name: "Anime", emoji: "🎌" },
  { slug: "gaming", name: "Gaming", emoji: "🎮" },
  { slug: "sports", name: "Sports", emoji: "⚽" },
  { slug: "photography", name: "Photography", emoji: "📸" },
  { slug: "travelling", name: "Travelling", emoji: "✈️" },
  { slug: "reading", name: "Reading", emoji: "📖" },
  { slug: "startups", name: "Startups", emoji: "🚀" },
  { slug: "entrepreneurship", name: "Entrepreneurship", emoji: "💼" },
  { slug: "design", name: "UI/UX Design", emoji: "🎨" },
  { slug: "movies", name: "Movies", emoji: "🎬" },
  { slug: "dance", name: "Dance", emoji: "💃" },
  { slug: "technology", name: "Technology", emoji: "🔬" },
];

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const SLOTS = ["Morning (8–12)", "Afternoon (12–4)", "Evening (4–8)", "Night (8–12)"] as const;

export const CHANNELS = [
  { slug: "cse-students", name: "CSE Students", kind: "branch", description: "Everything CSE — projects, placements, doubts." },
  { slug: "first-year", name: "First Year Students", kind: "year", description: "New to campus? Start here." },
  { slug: "upes-coders", name: "UPES Coders", kind: "interest", description: "Hackathons, DSA, open source and side projects." },
  { slug: "gaming-community", name: "Gaming Community", kind: "interest", description: "Find squads and tournaments." },
  { slug: "startup-community", name: "Startup Community", kind: "interest", description: "Ideas, co-founders and pitches." },
  { slug: "music-lovers", name: "Music Lovers", kind: "interest", description: "Jam sessions, playlists and gigs." },
  { slug: "bidholi-campus", name: "Bidholi Campus", kind: "campus", description: "Bidholi campus open chat." },
  { slug: "kandoli-campus", name: "Kandoli Campus", kind: "campus", description: "Kandoli campus open chat." },
] as const;

export const CAMPUS_COORDS: Record<string, { lat: number; lng: number }> = {
  Bidholi: { lat: 30.4159, lng: 77.9668 },
  Kandoli: { lat: 30.3838, lng: 77.9684 },
};

export const PERSONAS = [
  { id: "fun", label: "Supportive & Fun", emoji: "🌈" },
  { id: "vent", label: "Late-Night Vent", emoji: "🌙" },
  { id: "hype", label: "Hype & Playful", emoji: "🔥" },
  { id: "study", label: "Study Motivation", emoji: "📚" },
  { id: "career", label: "Career Mentor", emoji: "🧭" },
] as const;

export function ageFromDob(dob: string | Date | null | undefined): number | null {
  if (!dob) return null;
  const d = new Date(dob);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}
