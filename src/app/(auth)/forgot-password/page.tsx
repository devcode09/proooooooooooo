"use client";
import { useState } from "react";
import Link from "next/link";
import AuthFrame from "@/components/forms/AuthFrame";
import { Button, ErrorBox, Field } from "@/components/common/ui";
import { call } from "@/lib/client";

export default function ForgotPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ devLink?: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setLoading(true);
    try { setDone(await call("/api/auth/forgot", "POST", { email })); } catch (err) { setError((err as Error).message); }
    setLoading(false);
  };

  return (
    <AuthFrame title="Forgot password?" subtitle="Enter your email and we'll send a reset link."
      footer={<Link href="/login" className="font-semibold text-brand hover:underline">Back to log in</Link>}>
      {done ? (
        <div className="space-y-3 text-sm text-zinc-300">
          <p>If an account exists for <b>{email}</b>, a reset link has been sent. It expires in 1 hour.</p>
          {done.devLink && (
            <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-100">
              <p className="font-semibold">Dev mode — email delivery isn&apos;t configured.</p>
              <a href={done.devLink} className="mt-1 block break-all text-xs underline">{done.devLink}</a>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && <ErrorBox message={error} />}
          <Field label="University email"><input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
          <Button type="submit" loading={loading} className="w-full" size="lg">Send reset link</Button>
        </form>
      )}
    </AuthFrame>
  );
}
