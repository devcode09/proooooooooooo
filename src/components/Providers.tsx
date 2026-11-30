"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { call } from "@/lib/client";

export type AuthUser = {
  id: string; email: string; fullName: string; emailVerified: boolean; role: string; age: number | null;
  onboarded: boolean; hasAvatar: boolean; avatarVersion: number; campus: string | null; branch: string | null; year: number | null;
};
type AuthCtx = {
  user: AuthUser | null; loading: boolean; mailConfigured: boolean;
  refresh: () => Promise<void>; logout: () => Promise<void>;
};
const Auth = createContext<AuthCtx>({ user: null, loading: true, mailConfigured: false, refresh: async () => {}, logout: async () => {} });
export const useAuth = () => useContext(Auth);

type Toast = { id: number; msg: string; kind: "ok" | "err" };
const ToastCtx = createContext<(msg: string, kind?: "ok" | "err") => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export default function Providers({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mailConfigured, setMail] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const refresh = useCallback(async () => {
    try {
      const r = await call<{ user: AuthUser; mailConfigured: boolean }>("/api/auth/me");
      setUser(r.user); setMail(r.mailConfigured);
    } catch { setUser(null); }
    setLoading(false);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const logout = useCallback(async () => {
    await call("/api/auth/logout", "POST").catch(() => {});
    setUser(null);
    window.location.href = "/";
  }, []);

  const toast = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <Auth.Provider value={{ user, loading, mailConfigured, refresh, logout }}>
        <ToastCtx.Provider value={toast}>
          {children}
          <div className="pointer-events-none fixed bottom-24 left-1/2 z-[100] flex -translate-x-1/2 flex-col gap-2 md:bottom-6">
            <AnimatePresence>
              {toasts.map((t) => (
                <motion.div key={t.id} initial={{ opacity: 0, y: 16, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}
                  className="glass pointer-events-auto flex items-center gap-2 rounded-2xl px-4 py-3 text-sm shadow-xl" role="status">
                  {t.kind === "ok" ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <AlertCircle className="h-4 w-4 text-rose-400" />}
                  {t.msg}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </ToastCtx.Provider>
      </Auth.Provider>
    </MotionConfig>
  );
}
