"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import AuthFrame from "@/components/forms/AuthFrame";
import { LinkButton, Spinner } from "@/components/common/ui";
import { useAuth } from "@/components/Providers";
import { call } from "@/lib/client";

function Verify() {
  const token = useSearchParams().get("token");
  const { refresh } = useAuth();
  const [state, setState] = useState<"loading" | "ok" | "err">("loading");
  const [msg, setMsg] = useState("");
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return; ran.current = true;
    if (!token) { setState("err"); setMsg("This link is missing its token."); return; }
    call("/api/auth/verify", "POST", { token }).then(() => { setState("ok"); refresh(); }).catch((e) => { setState("err"); setMsg(e.message); });
  }, [token, refresh]);
  return (
    <AuthFrame title="Email verification" subtitle="Confirming your CampusCupid account.">
      {state === "loading" && <Spinner label="Verifying…" />}
      {state === "ok" && <div className="space-y-4 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" /><p>Your email is verified. 🎉</p><LinkButton href="/dashboard" className="w-full" size="lg">Go to CampusCupid</LinkButton></div>}
      {state === "err" && <div className="space-y-4 text-center"><XCircle className="mx-auto h-12 w-12 text-rose-400" /><p className="text-sm text-zinc-300">{msg}</p><LinkButton href="/dashboard" variant="outline" className="w-full">Log in and resend a link</LinkButton></div>}
    </AuthFrame>
  );
}
export default function VerifyPage() { return <Suspense><Verify /></Suspense>; }
