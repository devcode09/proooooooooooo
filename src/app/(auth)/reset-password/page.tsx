"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthFrame from "@/components/forms/AuthFrame";
import { Button, ErrorBox, Field } from "@/components/common/ui";
import { call } from "@/lib/client";

function ResetForm() {
  const token = useSearchParams().get("token") || "";
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    if (pw !== pw2) return setError("Passwords do not match");
    setLoading(true);
    try { await call("/api/auth/reset", "POST", { token, password: pw }); router.replace("/login?reset=1"); }
    catch (err) { setError((err as Error).message); setLoading(false); }
  };
  return (
    <AuthFrame title="Choose a new password" subtitle="Pick something strong you haven't used before."
      footer={<Link href="/login" className="font-semibold text-brand hover:underline">Back to log in</Link>}>
      {!token ? <ErrorBox message="This reset link is missing its token. Request a new one." /> : (
        <form onSubmit={submit} className="space-y-4">
          {error && <ErrorBox message={error} />}
          <Field label="New password" hint="8+ characters with a letter and a number."><input className="field" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" required /></Field>
          <Field label="Confirm new password"><input className="field" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" required /></Field>
          <Button type="submit" loading={loading} className="w-full" size="lg">Update password</Button>
        </form>
      )}
    </AuthFrame>
  );
}
export default function ResetPage() { return <Suspense><ResetForm /></Suspense>; }
