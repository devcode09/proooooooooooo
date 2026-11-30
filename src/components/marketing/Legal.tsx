import type { ReactNode } from "react";
import { Footer, Navbar } from "@/components/marketing/Shared";

export default function Legal({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="bg-aurora min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 pb-20 pt-32 sm:px-6">
        <h1 className="text-4xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-mute">Last updated: {updated}</p>
        <div className="glass mt-8 space-y-6 rounded-3xl p-6 text-sm leading-relaxed text-zinc-300 sm:p-8 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-white [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">{children}</div>
      </main>
      <Footer />
    </div>
  );
}
