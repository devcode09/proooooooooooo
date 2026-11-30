"use client";
import { useState } from "react";
import { Button, Modal } from "@/components/common/ui";
import { useToast } from "@/components/Providers";
import { call } from "@/lib/client";

const REASONS = ["Harassment or bullying", "Fake profile / impersonation", "Inappropriate content", "Spam or scam", "Underage user", "Made me feel unsafe", "Other"];

export function ReportModal({ open, onClose, userId, name }: { open: boolean; onClose: () => void; userId: string; name: string }) {
  const toast = useToast();
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { await call("/api/safety", "POST", { action: "report", userId, reason, details }); toast("Report submitted. Thank you for keeping campus safe."); onClose(); setDetails(""); }
    catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  };
  return (
    <Modal open={open} onClose={onClose} title={`Report ${name}`}>
      <div className="space-y-3">
        <p className="text-sm text-mute">Reports are confidential. We review every report.</p>
        <select className="field" value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select>
        <textarea className="field min-h-24" maxLength={1000} placeholder="Add details (optional)" value={details} onChange={(e) => setDetails(e.target.value)} />
        <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="danger" loading={busy} onClick={submit}>Submit report</Button></div>
      </div>
    </Modal>
  );
}

export function BlockModal({ open, onClose, userId, name, onDone }: { open: boolean; onClose: () => void; userId: string; name: string; onDone: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { await call("/api/safety", "POST", { action: "block", userId }); toast(`${name} has been blocked`); onClose(); onDone(); }
    catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  };
  return (
    <Modal open={open} onClose={onClose} title={`Block ${name}?`}>
      <p className="text-sm text-mute">They won&apos;t be able to see your profile, match with you or message you, and you won&apos;t see them. You can unblock anytime in Settings.</p>
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="danger" loading={busy} onClick={submit}>Block</Button></div>
    </Modal>
  );
}
