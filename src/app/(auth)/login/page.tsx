"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import AuthFrame from "@/components/forms/AuthFrame";
import { Button, ErrorBox, Field } from "@/components/common/ui";
import { useAuth } from "@/components/Providers";
import { call } from "@/lib/client";

function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      await call("/api/auth/login", "POST", { email, password });
      await refresh();
      const next = sp.get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
    } catch (err) { setError((err as Error).message); setLoading(false); }
  };

  return (
    <AuthFrame title="Welcome back" subtitle="Log in to find your campus people."
      footer={<>New to CampusCupid? <Link href="/register" className="font-semibold text-brand hover:underline">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {sp.get("reset") && <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-emerald-200">Password updated. Please log in.</div>}
        {error && <ErrorBox message={error} />}
        <Field label="University email"><input className="field" type="email" autoComplete="email" placeholder="you@stu.upes.ac.in" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
        <Field label="Password">
          <div className="relative">
            <input className="field !pr-12" type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-mute">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </div>
        </Field>
        <div className="text-right text-sm"><Link href="/forgot-password" className="text-brand hover:underline">Forgot password?</Link></div>
        <Button type="submit" loading={loading} className="w-full" size="lg">Log in</Button>
      </form>
    </AuthFrame>
  );
}
export default function LoginPage() { return <Suspense><LoginForm /></Suspense>; }
