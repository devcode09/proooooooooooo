import type { Metadata } from "next";
import Legal from "@/components/marketing/Legal";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return (
    <Legal title="Terms & Conditions" updated="January 2026">
      <p>By creating an account on CampusCupid you agree to these terms.</p>
      <section><h2>Eligibility</h2><ul><li>You must be at least 16 years old to register and must be a UPES student or member of the campus community.</li><li>Dating, Secret Crush and Mystery features are for verified adults aged 18 or above only.</li><li>You must provide accurate information, including your date of birth.</li></ul></section>
      <section><h2>Community rules</h2><ul><li>Be respectful. No harassment, hate speech, threats, or discrimination.</li><li>No fake profiles, impersonation, spam, scams or commercial solicitation.</li><li>No sexual, explicit or illegal content. Never pressure anyone to share personal details.</li><li>Respect consent. “No” means no, and blocked users must not be contacted.</li></ul></section>
      <section><h2>Safety</h2><p>You can report or block any user. We may warn, restrict or remove accounts that violate these terms. Meet new people in public, well-lit campus places and tell a friend — you are responsible for your own safety offline.</p></section>
      <section><h2>Cupid AI Bestie</h2><p>Cupid AI Bestie is an AI, not a human, counsellor, doctor or lawyer. Its responses may be inaccurate. In an emergency or if you are in distress, contact local emergency services (112) or the Tele-MANAS helpline (14416).</p></section>
      <section><h2>Your content</h2><p>You keep ownership of what you post, and give us permission to display it within the service. You can delete your account and content at any time.</p></section>
      <section><h2>Disclaimers</h2><p>CampusCupid is provided “as is”, is independent of and not officially affiliated with UPES, and map data comes from OpenStreetMap contributors and may be incomplete. We may update these terms; continued use means you accept the changes.</p></section>
    </Legal>
  );
}
