"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, X } from "lucide-react";
import { Avatar, Button, ErrorBox, Field, Spinner, Tag } from "@/components/common/ui";
import { useAuth, useToast } from "@/components/Providers";
import { call, type Profile } from "@/lib/client";
import { BRANCHES, CAMPUSES, DAYS, INTERESTS, MODES, SLOTS, YEARS } from "@/lib/constants";

function TagInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [text, setText] = useState("");
  const add = () => {
    const t = text.trim().replace(/,$/, "");
    if (t && !value.includes(t) && value.length < 12) onChange([...value, t]);
    setText("");
  };
  return (
    <div>
      <input className="field" value={text} placeholder={placeholder} maxLength={40} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }} onBlur={add} />
      <div className="mt-2 flex flex-wrap gap-2">
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs">
            {v}<button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))}><X className="h-3 w-3" /></button>
          </span>
        ))}
      </div>
    </div>
  );
}

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export default function ProfileForm({ mode }: { mode: "onboarding" | "edit" }) {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [age, setAge] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({
    fullName: "", branch: BRANCHES[0] as string, year: 1, campus: "Bidholi" as string, bio: "", hobbies: [] as string[], skills: [] as string[],
    favoriteMusic: "", favoriteActivities: "", connectionModes: ["friendship"] as string[], availableDays: [] as string[], timeSlots: [] as string[], interests: [] as string[],
  });

  useEffect(() => {
    call<{ profile: Profile; age: number | null }>("/api/profile").then(({ profile: p, age }) => {
      setAge(age);
      setF({
        fullName: p.fullName, branch: p.branch ?? BRANCHES[0], year: p.year ?? 1, campus: p.campus ?? "Bidholi", bio: p.bio, hobbies: p.hobbies, skills: p.skills,
        favoriteMusic: p.favoriteMusic, favoriteActivities: p.favoriteActivities, connectionModes: p.modes.length ? p.modes : ["friendship"],
        availableDays: p.days, timeSlots: p.slots, interests: p.interests,
      });
      setLoaded(true);
    }).catch((e) => setError(e.message));
  }, []);

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData(); fd.append("file", file);
      const res = await fetch("/api/profile/avatar", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      await refresh(); toast("Profile picture updated");
    } catch (e) { toast((e as Error).message, "err"); }
    setUploading(false);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    if (!f.interests.length) return setError("Pick at least one interest so we can find your people.");
    setSaving(true);
    try {
      await call("/api/profile", "PUT", { ...f, complete: true });
      await refresh();
      toast(mode === "edit" ? "Profile saved" : "Welcome to CampusCupid! 🎉");
      router.replace(mode === "edit" ? "/me" : "/dashboard");
    } catch (err) { setError((err as Error).message); setSaving(false); }
  };

  if (!loaded) return error ? <ErrorBox message={error} /> : <Spinner label="Loading your profile…" />;
  const adult = (age ?? 0) >= 18;
  const sec = "glass rounded-3xl p-5 sm:p-6 space-y-4";

  return (
    <form onSubmit={save} className="space-y-5">
      {error && <ErrorBox message={error} />}
      <section className={sec}>
        <h2 className="text-lg font-bold">Basics</h2>
        <div className="flex items-center gap-4">
          <Avatar name={f.fullName || "You"} src={user?.hasAvatar ? `/api/avatar/${user.id}?v=${user.avatarVersion}` : null} size={84} />
          <div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            <Button type="button" variant="outline" size="sm" loading={uploading} icon={<Camera className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>Upload photo</Button>
            <p className="mt-1.5 text-xs text-mute">JPG, PNG or WebP · max 1.5 MB</p>
          </div>
        </div>
        <Field label="Full name"><input className="field" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} required minLength={2} /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Campus"><select className="field" value={f.campus} onChange={(e) => setF({ ...f, campus: e.target.value })}>{CAMPUSES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Branch"><select className="field" value={f.branch} onChange={(e) => setF({ ...f, branch: e.target.value })}>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select></Field>
          <Field label="Year"><select className="field" value={f.year} onChange={(e) => setF({ ...f, year: Number(e.target.value) })}>{YEARS.map((y) => <option key={y} value={y}>Year {y}</option>)}</select></Field>
        </div>
        <Field label="Bio" hint={`${f.bio.length}/400`}><textarea className="field min-h-24" maxLength={400} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} placeholder="Tell people what you're about…" /></Field>
      </section>

      <section className={sec}>
        <h2 className="text-lg font-bold">Interests <span className="text-sm font-normal text-mute">— pick what you love</span></h2>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((i) => <Tag key={i.slug} active={f.interests.includes(i.slug)} onClick={() => setF({ ...f, interests: toggle(f.interests, i.slug) })}>{i.emoji} {i.name}</Tag>)}
        </div>
        <Field label="Hobbies" hint="Press Enter to add"><TagInput value={f.hobbies} onChange={(hobbies) => setF({ ...f, hobbies })} placeholder="e.g. chess, cycling, baking" /></Field>
        <Field label="Skills" hint="Press Enter to add"><TagInput value={f.skills} onChange={(skills) => setF({ ...f, skills })} placeholder="e.g. React, Figma, Python" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Favorite music"><input className="field" maxLength={120} value={f.favoriteMusic} onChange={(e) => setF({ ...f, favoriteMusic: e.target.value })} placeholder="Artists, genres…" /></Field>
          <Field label="Favorite activities"><input className="field" maxLength={200} value={f.favoriteActivities} onChange={(e) => setF({ ...f, favoriteActivities: e.target.value })} placeholder="Trekking, jam sessions…" /></Field>
        </div>
      </section>

      <section className={sec}>
        <h2 className="text-lg font-bold">Connection mode</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {MODES.map((m) => {
            const disabled = m.id === "dating" && !adult;
            const on = f.connectionModes.includes(m.id);
            return (
              <button type="button" key={m.id} disabled={disabled} onClick={() => setF({ ...f, connectionModes: toggle(f.connectionModes, m.id) })}
                className={`rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${on ? "border-brand bg-brand/15" : "border-white/10 hover:bg-white/5"}`}>
                <span className="text-2xl">{m.emoji}</span><p className="mt-1 font-bold">{m.label}</p>
                <p className="text-xs text-mute">{disabled ? "18+ only" : on ? "Selected" : "Tap to enable"}</p>
              </button>
            );
          })}
        </div>
        {!adult && <p className="text-xs text-mute">Dating mode is limited to verified adults aged 18 or above.</p>}
      </section>

      <section className={sec}>
        <h2 className="text-lg font-bold">Availability</h2>
        <div><p className="mb-2 text-sm font-medium">Available days</p><div className="flex flex-wrap gap-2">{DAYS.map((d) => <Tag key={d} active={f.availableDays.includes(d)} onClick={() => setF({ ...f, availableDays: toggle(f.availableDays, d) })}>{d}</Tag>)}</div></div>
        <div><p className="mb-2 text-sm font-medium">Free time slots</p><div className="flex flex-wrap gap-2">{SLOTS.map((s) => <Tag key={s} active={f.timeSlots.includes(s)} onClick={() => setF({ ...f, timeSlots: toggle(f.timeSlots, s) })}>{s}</Tag>)}</div></div>
      </section>

      <div className="flex justify-end gap-3">
        {mode === "edit" && <Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button>}
        <Button type="submit" size="lg" loading={saving}>{mode === "edit" ? "Save changes" : "Finish & start discovering"}</Button>
      </div>
    </form>
  );
}
