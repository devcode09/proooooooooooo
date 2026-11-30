"use client";
import { useState } from "react";
import { useToast } from "@/components/Providers";
import { call } from "@/lib/client";

export function useInteract(onMatched?: () => void) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [matchedName, setMatchedName] = useState<string | null>(null);
  const act = async (toUserId: string, mode: string, kind: "like" | "super" | "pass" | "secret", name = "them") => {
    setBusy(true);
    try {
      const r = await call<{ matched: boolean }>("/api/interact", "POST", { toUserId, mode, kind });
      if (r.matched) { setMatchedName(name); onMatched?.(); }
      else if (kind === "like") toast(mode === "dating" ? "Like sent ❤️" : "Interest sent 💜");
      else if (kind === "super") toast("Super Like sent ⭐");
      else if (kind === "secret") toast("Secret crush saved — your identity stays hidden 🤫");
      setBusy(false);
      return true;
    } catch (e) { toast((e as Error).message, "err"); setBusy(false); return false; }
  };
  return { act, busy, matchedName, clearMatch: () => setMatchedName(null) };
}
