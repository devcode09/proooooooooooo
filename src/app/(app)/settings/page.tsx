"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Compass, KeyRound, LogOut, Pencil, Settings as Cog, ShieldCheck, Trash2, UserX } from "lucide-react";
import { Button, Card, ErrorBox, Field, Modal, PageHeader, Spinner, Toggle } from "@/components/common/ui";
import { useAuth, useToast } from "@/components/Providers";
import { call, useFetch } from "@/lib/client";

type Prefs = {
  accountVisible: boolean; showOnline: boolean; showLikesYou: boolean; allowMessagesFrom: string; discoverCampus: string;
  discoverMinAge: number; discoverMaxAge: number; mysteryOptIn: boolean; notifyLikes: boolean; notifyMatches: boolean; notifyMessages: boolean; notifyAnnouncements: boolean;
};

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const { data, error, loading, reload, setData } = useFetch<{ prefs: Prefs }>("/api/preferences");
  const blocked = useFetch<{ blocked: { id: string; name: string }[] }>("/api/safety");
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [pwBusy, setPwBusy] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [delPw, setDelPw] = useState("");
  const [delErr, setDelErr] = useState("");

  if (loading || !user) return <Spinner />;
  if (error || !data) return <ErrorBox message={error ?? "Failed to load"} onRetry={reload} />;
  const p = data.prefs;

  const update = async (patch: Partial<Prefs>) => {
    setData({ prefs: { ...p, ...patch } });
    try { await call("/api/preferences", "PUT", patch); } catch (e) { toast((e as Error).message, "err"); reload(); }
  };
  const changePw = async (e: React.FormEvent) => {
    e.preventDefault(); setPwBusy(true);
    try { await call("/api/account", "PUT", pw); toast("Password changed. Please log in again."); window.location.href = "/login"; }
    catch (er) { toast((er as Error).message, "err"); setPwBusy(false); }
  };
  const unblock = async (id: string) => { await call("/api/safety", "POST", { action: "unblock", userId: id }); toast("User unblocked"); blocked.reload(); };
  const del = async () => {
    setDelErr("");
    try { await call("/api/account", "DELETE", { password: delPw }); window.location.href = "/"; } catch (e) { setDelErr((e as Error).message); }
  };
  const section = (title: string, icon: React.ReactNode, children: React.ReactNode) => (
    <Card className="p-5 sm:p-6"><h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><span className="text-brand">{icon}</span>{title}</h2>{children}</Card>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Settings" subtitle="Control your account, privacy and discovery." icon={<Cog className="h-5 w-5" />} />

      {section("Account", <Cog className="h-5 w-5" />, (
        <div className="space-y-2 text-sm">
          <div className="flex justify-between gap-4"><span className="text-mute">Name</span><span>{user.fullName}</span></div>
          <div className="flex justify-between gap-4"><span className="text-mute">Email</span><span className="truncate">{user.email}</span></div>
          <div className="flex justify-between gap-4"><span className="text-mute">Email status</span><span className={user.emailVerified ? "text-emerald-300" : "text-amber-300"}>{user.emailVerified ? "Verified" : "Not verified"}</span></div>
          <div className="pt-2"><Link href="/me/edit" className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/5"><Pencil className="h-4 w-4" />Edit profile</Link></div>
        </div>
      ))}

      {section("Change password", <KeyRound className="h-5 w-5" />, (
        <form onSubmit={changePw} className="grid gap-3 sm:grid-cols-2">
          <Field label="Current password"><input className="field" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required /></Field>
          <Field label="New password" hint="8+ chars, letter & number"><input className="field" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required /></Field>
          <div className="sm:col-span-2"><Button type="submit" loading={pwBusy}>Update password</Button></div>
        </form>
      ))}

      {section("Notification preferences", <Bell className="h-5 w-5" />, (
        <div>
          <Toggle checked={p.notifyLikes} onChange={(v) => update({ notifyLikes: v })} label="Likes & connection requests" />
          <Toggle checked={p.notifyMatches} onChange={(v) => update({ notifyMatches: v })} label="New matches" />
          <Toggle checked={p.notifyMessages} onChange={(v) => update({ notifyMessages: v })} label="New messages" />
          <Toggle checked={p.notifyAnnouncements} onChange={(v) => update({ notifyAnnouncements: v })} label="Campus announcements" />
        </div>
      ))}

      {section("Discovery preferences", <Compass className="h-5 w-5" />, (
        <div className="space-y-3">
          <Field label="Show me students from"><select className="field" value={p.discoverCampus} onChange={(e) => update({ discoverCampus: e.target.value })}><option value="any">Both campuses</option><option value="same">My campus only</option></select></Field>
          {(user.age ?? 0) >= 18 && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Dating: min age"><input className="field" type="number" min={18} max={60} value={p.discoverMinAge} onChange={(e) => update({ discoverMinAge: Math.max(18, Number(e.target.value) || 18) })} /></Field>
              <Field label="Dating: max age"><input className="field" type="number" min={18} max={60} value={p.discoverMaxAge} onChange={(e) => update({ discoverMaxAge: Math.min(60, Number(e.target.value) || 35) })} /></Field>
            </div>
          )}
          <Toggle checked={p.mysteryOptIn} onChange={(v) => update({ mysteryOptIn: v })} label="Mystery matching" hint="Be paired for anonymous chats (18+)." />
        </div>
      ))}

      {section("Privacy controls & visibility", <ShieldCheck className="h-5 w-5" />, (
        <div>
          <Toggle checked={p.accountVisible} onChange={(v) => update({ accountVisible: v })} label="Visible in Discover & Explore" hint="Turn off to hide your profile from everyone except your matches." />
          <Toggle checked={p.showOnline} onChange={(v) => update({ showOnline: v })} label="Show online status" />
          <Toggle checked={p.showLikesYou} onChange={(v) => update({ showLikesYou: v })} label="Show who liked me" hint="If off, you'll only see a count." />
          <div className="px-3 pt-2"><Field label="Who can message me"><select className="field" value={p.allowMessagesFrom} onChange={(e) => update({ allowMessagesFrom: e.target.value })}><option value="matches">Only my matches</option><option value="everyone">Everyone on CampusCupid</option></select></Field></div>
        </div>
      ))}

      {section("Blocked users", <UserX className="h-5 w-5" />, (
        blocked.data?.blocked.length ? <ul className="space-y-2">{blocked.data.blocked.map((b) => <li key={b.id} className="flex items-center justify-between rounded-2xl bg-white/5 p-3 text-sm"><span>{b.name}</span><Button size="sm" variant="outline" onClick={() => unblock(b.id)}>Unblock</Button></li>)}</ul>
          : <p className="text-sm text-mute">You haven&apos;t blocked anyone.</p>
      ))}

      <Card className="space-y-3 p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-rose-300"><Trash2 className="h-5 w-5" />Session & danger zone</h2>
        <div className="flex flex-wrap gap-3"><Button variant="outline" icon={<LogOut className="h-4 w-4" />} onClick={logout}>Log out</Button><Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDelOpen(true)}>Delete account</Button></div>
        <p className="text-xs text-mute">Deleting your account permanently removes your profile, matches, messages and data. This can&apos;t be undone.</p>
      </Card>

      <Modal open={delOpen} onClose={() => setDelOpen(false)} title="Delete your account?">
        <p className="mb-3 text-sm text-mute">Enter your password to permanently delete your CampusCupid account.</p>
        {delErr && <div className="mb-3"><ErrorBox message={delErr} /></div>}
        <input className="field" type="password" placeholder="Password" value={delPw} onChange={(e) => setDelPw(e.target.value)} autoComplete="current-password" />
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => setDelOpen(false)}>Cancel</Button><Button variant="danger" onClick={del} disabled={!delPw}>Delete forever</Button></div>
      </Modal>
      <span className="hidden">{router ? "" : ""}</span>
    </div>
  );
}
