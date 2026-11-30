"use client";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCheck, Heart, Megaphone, MessageCircle, Send, Sparkles } from "lucide-react";
import { Button, EmptyState, ErrorBox, PageHeader, Spinner } from "@/components/common/ui";
import { call, timeAgo, useFetch } from "@/lib/client";

type N = { id: string; type: string; title: string; body: string; link: string | null; readAt: string | null; createdAt: string };
const ICONS: Record<string, typeof Bell> = { like: Sparkles, match: Heart, message: MessageCircle, request: Send, announcement: Megaphone };

export default function NotificationsPage() {
  const router = useRouter();
  const { data, error, loading, reload, silentReload } = useFetch<{ unread: number; items: N[] }>("/api/notifications", { interval: 8000 });
  const read = async (n: N) => {
    if (!n.readAt) await call("/api/notifications", "POST", { id: n.id }).catch(() => {});
    silentReload();
    if (n.link) router.push(n.link);
  };
  const readAll = async () => { await call("/api/notifications", "POST", { all: true }); silentReload(); };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Notifications" subtitle={data ? `${data.unread} unread` : undefined} icon={<Bell className="h-5 w-5" />}
        action={<Button variant="outline" size="sm" icon={<CheckCheck className="h-4 w-4" />} disabled={!data?.unread} onClick={readAll}>Mark all as read</Button>} />
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : !data?.items.length ? (
        <EmptyState icon={<Bell className="h-7 w-7" />} title="You're all caught up" text="Likes, matches, messages and campus announcements will appear here in real time." />
      ) : (
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {data.items.map((n) => {
              const Icon = ICONS[n.type] ?? Bell;
              return (
                <motion.li key={n.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
                  <button onClick={() => read(n)} className={`glass flex w-full items-start gap-3 rounded-2xl p-4 text-left transition hover:border-brand/40 ${n.readAt ? "opacity-70" : "border-brand/30"}`}>
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${n.readAt ? "bg-white/10" : "bg-brand-gradient"}`}><Icon className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{n.title}</span>{n.body && <span className="block truncate text-sm text-mute">{n.body}</span>}<span className="mt-0.5 block text-xs text-zinc-500">{timeAgo(n.createdAt)}</span></span>
                    {!n.readAt && <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-rose" aria-label="Unread" />}
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
