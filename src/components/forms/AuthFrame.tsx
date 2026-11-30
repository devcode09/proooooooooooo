"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Logo, Particles } from "@/components/common/ui";

export default function AuthFrame({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="bg-aurora relative grid min-h-screen place-items-center overflow-hidden px-4 py-10">
      <div className="bg-grid absolute inset-0" />
      <Particles />
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="relative w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo size="lg" /></div>
        <div className="glass glow-border rounded-[28px] p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-mute">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-5 text-center text-sm text-mute">{footer}</div>}
        <p className="mt-6 text-center text-xs text-zinc-500"><Link href="/" className="hover:text-white">← Back to home</Link></p>
      </motion.div>
    </div>
  );
}
