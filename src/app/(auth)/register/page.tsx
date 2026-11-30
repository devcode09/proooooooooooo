"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthFrame from "@/components/forms/AuthFrame";
import { Button, ErrorBox, Field } from "@/components/common/ui";
import { useAuth } from "@/components/Providers";
import { call } from "@/lib/client";
import { BRANCHES, CAMPUSES, YEARS } from "@/lib/constants";

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [f, setF] = useState({ fullName: "", email: "", password: "", confirmPassword: "", dob: "", campus: "Bidholi", branch: BRANCHES[0] as string, year: "1" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ devLink?: string; emailSent?: boolean } | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    if (f.password !== f.confirmPassword) return setError("Passwords do not match");
    setLoading(true);
    try {
      const r = await call<{ devLink?: string; emailSent?: boolean }>("/api/auth/register", "POST", { ...f, year: Number(f.year) });
      await refresh();
      setDone(r);
    } catch (err) { setError((err as Error).message); }
    setLoading(false);
  };

  if (done) {
    return (
      <AuthFrame title="Check your inbox 💌" subtitle="Your account is created. One more step: verify your email.">
        <div className="space-y-4 text-sm text-zinc-300">
          {done.emailSent ? <p>We sent a verification link to <b>{f.email}</b>. It expires in 24 hours.</p> : (
            <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-100">
              <p className="font-semibold">Email delivery isn&apos;t configured on this server.</p>
              <p className="mt-1">Development mode — use this link to verify your address:</p>
              {done.devLink && <a href={done.devLink} className="mt-2 block break-all text-xs underline">{done.devLink}</a>}
            </div>
          )}
          <p className="text-mute">You can continue without verifying, but Dating mode requires a verified email.</p>
          <Button className="w-full" size="lg" onClick={() => router.replace("/onboarding")}>Continue to set up my profile</Button>
        </div>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame title="Join CampusCupid" subtitle="Create your account in under a minute."
      footer={<>Already have an account? <Link href="/login" className="font-semibold text-brand hover:underline">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        {error && <ErrorBox message={error} />}
        <Field label="Full name"><input className="field" value={f.fullName} onChange={set("fullName")} autoComplete="name" required /></Field>
        <Field label="University email" hint="Use your official UPES email where possible."><input className="field" type="email" value={f.email} onChange={set("email")} autoComplete="email" placeholder="you@stu.upes.ac.in" required /></Field>
        <Field label="Date of birth" hint="Used only to verify age. Dating mode is for 18+."><input className="field" type="date" value={f.dob} onChange={set("dob")} max={new Date().toISOString().slice(0, 10)} required /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Campus"><select className="field" value={f.campus} onChange={set("campus")}>{CAMPUSES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Academic year"><select className="field" value={f.year} onChange={set("year")}>{YEARS.map((y) => <option key={y} value={y}>Year {y}</option>)}</select></Field>
        </div>
        <Field label="Academic branch"><select className="field" value={f.branch} onChange={set("branch")}>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select></Field>
        <Field label="Password" hint="8+ characters with a letter and a number."><input className="field" type="password" value={f.password} onChange={set("password")} autoComplete="new-password" required minLength={8} /></Field>
        <Field label="Confirm password"><input className="field" type="password" value={f.confirmPassword} onChange={set("confirmPassword")} autoComplete="new-password" required /></Field>
        <p className="text-xs text-mute">By signing up you agree to our <Link href="/terms" className="text-brand underline">Terms</Link> and <Link href="/privacy" className="text-brand underline">Privacy Policy</Link>.</p>
        <Button type="submit" loading={loading} className="w-full" size="lg">Create account</Button>
      </form>
    </AuthFrame>
  );
}
