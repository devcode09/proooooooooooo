"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export async function call<T = unknown>(url: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method, credentials: "same-origin",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((data as { error?: string }).error || "Request failed") as Error & { status: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export function useFetch<T>(url: string | null, opts: { interval?: number } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!url);
  const urlRef = useRef(url);
  urlRef.current = url;

  const load = useCallback(async (silent = false) => {
    const u = urlRef.current;
    if (!u) return;
    if (!silent) setLoading(true);
    try {
      const d = await call<T>(u);
      if (urlRef.current === u) { setData(d); setError(null); }
    } catch (e) {
      if (urlRef.current === u) setError((e as Error).message);
    } finally {
      if (!silent && urlRef.current === u) setLoading(false);
    }
  }, []);

  useEffect(() => { setData(null); if (url) load(); else setLoading(false); }, [url, load]);
  useEffect(() => {
    if (!opts.interval || !url) return;
    const t = setInterval(() => { if (!document.hidden) load(true); }, opts.interval);
    return () => clearInterval(t);
  }, [opts.interval, url, load]);

  return { data, error, loading, reload: () => load(), silentReload: () => load(true), setData };
}

export function timeAgo(d: string | Date) {
  const s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(d).toLocaleDateString();
}
export const clock = (d: string | Date) => new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export type Profile = {
  id: string; fullName: string; age: number | null; branch: string | null; year: number | null; campus: string | null;
  bio: string; hobbies: string[]; skills: string[]; favoriteMusic: string; favoriteActivities: string;
  modes: string[]; days: string[]; slots: string[]; interests: string[]; avatarUrl: string | null;
  online: boolean; isDemo: boolean; emailVerified: boolean;
};
export type Compat = { score: number; reasons: string[]; sharedInterests: string[] };
export type DiscoverProfile = Profile & { compat: Compat };
