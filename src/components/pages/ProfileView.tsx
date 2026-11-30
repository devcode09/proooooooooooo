"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Ban, Check, Flag, Heart, MessageCircle, Pencil, Send, Star } from "lucide-react";
import { Avatar, Button, Card, EmptyState, ErrorBox, Spinner, Tag } from "@/components/common/ui";
import { CompatRing, DemoBadge, InterestTags, Meta, modeLabel } from "@/components/cards/ProfileCards";
import { BlockModal, ReportModal } from "@/components/cards/SafetyModals";
import { useInteract } from "@/components/cards/useInteract";
import { useToast } from "@/components/Providers";
import { call, useFetch, type Compat, type Profile } from "@/lib/client";

type Data = {
  profile: Profile; compat: Compat; compatMode: string; isSelf: boolean; iBlocked: boolean; matchedModes: string[];
  myInteractions: Record<string, string>; availableModes: string[]; canMessage: boolean;
};

export default function ProfileView({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const { data, error, loading, reload } = useFetch<Data>(`/api/profiles/${id}`);
  const { act, busy } = useInteract(() => reload());
  const [report, setReport] = useState(false);
  const [block, setBlock] = useState(false);
  const [msgBusy, setMsgBusy] = useState(false);

  if (loading) return <Spinner label="Loading profile…" />;
  if (error || !data) return <EmptyState icon={<Ban className="h-7 w-7" />} title="Profile unavailable" text={error ?? "This profile can't be shown."} action={<Button onClick={() => router.back()}>Go back</Button>} />;
  const { profile: p, compat, isSelf } = data;

  const message = async () => {
    setMsgBusy(true);
    try { const r = await call<{ id: string }>("/api/chat/conversations", "POST", { userId: p.id }); router.push(`/chat?c=${r.id}`); }
    catch (e) { toast((e as Error).message, "err"); setMsgBusy(false); }
  };
  const unblock = async () => { await call("/api/safety", "POST", { action: "unblock", userId: p.id }); toast("Unblocked"); reload(); };
  const connectMode = data.availableModes.includes("friendship") ? "friendship" : data.availableModes[0];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <Card glow className="overflow-hidden">
          <div className="h-32 bg-gradient-to-r from-deep/60 via-brand/40 to-rose/50 sm:h-40" />
          <div className="px-5 pb-6 sm:px-8">
            <div className="-mt-14 flex flex-wrap items-end gap-5">
              <div className="rounded-full border-4 border-card"><Avatar name={p.fullName} src={p.avatarUrl} size={112} online={p.online} /></div>
              <div className="min-w-0 flex-1 pb-1">
                <h1 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold sm:text-3xl">{p.fullName}{p.emailVerified && <span title="Email verified" className="grid h-6 w-6 place-items-center rounded-full bg-emerald-500/20 text-emerald-300"><Check className="h-4 w-4" /></span>}{p.isDemo && <DemoBadge />}</h1>
                <Meta p={p} />
              </div>
              {!isSelf && <CompatRing score={compat.score} size={72} />}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {isSelf ? <Link href="/me/edit" className="bg-brand-gradient btn-glow inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"><Pencil className="h-4 w-4" />Edit profile</Link> : data.iBlocked ? (
                <Button variant="outline" onClick={unblock}>Unblock {p.fullName.split(" ")[0]}</Button>
              ) : (
                <>
                  {connectMode && <Button icon={<Send className="h-4 w-4" />} loading={busy} disabled={!!data.myInteractions[connectMode] && data.myInteractions[connectMode] !== "pass"}
                    onClick={async () => { if (await act(p.id, connectMode, "like", p.fullName)) reload(); }}>
                    {data.myInteractions[connectMode] && data.myInteractions[connectMode] !== "pass" ? (data.matchedModes.includes(connectMode) ? "Connected" : "Interest sent") : `Connect (${modeLabel(connectMode)})`}</Button>}
                  {data.availableModes.includes("dating") && <Button variant="outline" icon={<Heart className="h-4 w-4" />} loading={busy} disabled={!!data.myInteractions.dating && data.myInteractions.dating !== "pass"}
                    onClick={async () => { if (await act(p.id, "dating", "like", p.fullName)) reload(); }}>{data.myInteractions.dating && data.myInteractions.dating !== "pass" ? "Liked" : "Like"}</Button>}
                  {connectMode && <Button variant="ghost" icon={<Star className="h-4 w-4" />} loading={busy} onClick={async () => { if (await act(p.id, connectMode, "super", p.fullName)) reload(); }}>Super Like</Button>}
                  {data.canMessage && <Button variant="ghost" icon={<MessageCircle className="h-4 w-4" />} loading={msgBusy} onClick={message}>Message</Button>}
                  <Button variant="ghost" icon={<Flag className="h-4 w-4" />} onClick={() => setReport(true)}>Report</Button>
                  <Button variant="danger" icon={<Ban className="h-4 w-4" />} onClick={() => setBlock(true)}>Block</Button>
                </>
              )}
            </div>
            {!isSelf && !data.canMessage && !data.iBlocked && <p className="mt-3 text-xs text-mute">Messaging unlocks once you match, or if this student allows messages from everyone.</p>}
          </div>
        </Card>
      </motion.div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-6 md:col-span-2">
          <Card className="p-6"><h2 className="mb-2 font-bold">About</h2><p className="whitespace-pre-line text-sm text-zinc-300">{p.bio || "No bio yet."}</p></Card>
          <Card className="space-y-4 p-6">
            <div><h2 className="mb-2 font-bold">Interests</h2>{p.interests.length ? <InterestTags slugs={p.interests} max={20} highlight={isSelf ? [] : compat.sharedInterests} /> : <p className="text-sm text-mute">None yet.</p>}</div>
            {p.hobbies.length > 0 && <div><h2 className="mb-2 font-bold">Hobbies</h2><div className="flex flex-wrap gap-2">{p.hobbies.map((h) => <Tag key={h} tone="muted">{h}</Tag>)}</div></div>}
            {p.skills.length > 0 && <div><h2 className="mb-2 font-bold">Skills</h2><div className="flex flex-wrap gap-2">{p.skills.map((h) => <Tag key={h} tone="pink">{h}</Tag>)}</div></div>}
            {(p.favoriteMusic || p.favoriteActivities) && <div className="grid gap-3 text-sm sm:grid-cols-2">
              {p.favoriteMusic && <div><p className="text-xs text-mute">Favorite music</p><p>{p.favoriteMusic}</p></div>}
              {p.favoriteActivities && <div><p className="text-xs text-mute">Favorite activities</p><p>{p.favoriteActivities}</p></div>}
            </div>}
          </Card>
        </div>
        <div className="space-y-6">
          {!isSelf && (
            <Card className="p-6">
              <h2 className="mb-3 font-bold">Compatibility · {compat.score}%</h2>
              <ul className="space-y-1.5 text-sm text-zinc-300">{compat.reasons.length ? compat.reasons.map((r) => <li key={r}>✓ {r}</li>) : <li className="text-mute">Few overlaps — a chance to meet someone new.</li>}</ul>
              <p className="mt-3 text-xs text-mute">Based on shared interests, campus, branch, year, modes and availability.</p>
            </Card>
          )}
          <Card className="space-y-3 p-6">
            <h2 className="font-bold">Availability</h2>
            <div className="flex flex-wrap gap-1.5">{p.days.length ? p.days.map((d) => <Tag key={d} tone="muted">{d}</Tag>) : <span className="text-sm text-mute">Not shared</span>}</div>
            <div className="flex flex-wrap gap-1.5">{p.slots.map((s) => <Tag key={s}>{s}</Tag>)}</div>
            <h2 className="pt-2 font-bold">Open to</h2>
            <div className="flex flex-wrap gap-1.5">{p.modes.filter((m) => isSelf || data.availableModes.includes(m)).map((m) => <Tag key={m} tone="pink">{modeLabel(m)}</Tag>)}</div>
          </Card>
        </div>
      </div>

      {!isSelf && <><ReportModal open={report} onClose={() => setReport(false)} userId={p.id} name={p.fullName} /><BlockModal open={block} onClose={() => setBlock(false)} userId={p.id} name={p.fullName} onDone={() => router.push("/discover")} /></>}
      {error && <ErrorBox message={error} />}
    </div>
  );
}
