import type { Metadata } from "next";
import { Heart, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Footer, Navbar, TeamGrid } from "@/components/marketing/Shared";

export const metadata: Metadata = { title: "About Us" };

export default function AboutPage() {
  const values = [
    { icon: Users, t: "Connection first", d: "We help students step outside their branch and batch bubble and meet people who share their interests." },
    { icon: ShieldCheck, t: "Safety by design", d: "Age-gated dating, consent-based anonymity, blocking, reporting and strong privacy controls." },
    { icon: Sparkles, t: "Genuine matching", d: "Transparent compatibility scores built from real shared interests, campus, branch and availability." },
    { icon: Heart, t: "Campus-native", d: "Made for UPES Dehradun — Bidholi and Kandoli — by students who live the campus life." },
  ];
  return (
    <div className="bg-aurora min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-32 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-brand">About CampusCupid</p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-6xl">Find your <span className="text-gradient">campus people</span></h1>
          <p className="mt-5 text-lg text-mute">On a campus with thousands of students, most of us only meet people from our own branch or batch. CampusCupid connects UPES students by interests, availability and vibe — for friendships, study partners, teammates and meaningful connections.</p>
        </div>
        <div className="mt-14 grid gap-4 sm:grid-cols-2">
          {values.map((v) => (
            <div key={v.t} className="glass rounded-3xl p-6"><v.icon className="mb-3 h-6 w-6 text-brand" /><h3 className="font-bold">{v.t}</h3><p className="mt-1 text-sm text-mute">{v.d}</p></div>
          ))}
        </div>
        <section id="team" className="scroll-mt-24 pt-24">
          <div className="mb-10 text-center"><p className="text-sm font-bold uppercase tracking-widest text-brand">Our Team</p><h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">The founding members</h2></div>
          <TeamGrid />
        </section>
      </main>
      <Footer />
    </div>
  );
}
