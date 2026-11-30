import type { Metadata } from "next";
import Legal from "@/components/marketing/Legal";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <Legal title="Privacy Policy" updated="January 2026">
      <p>CampusCupid (“we”, “us”) is a campus networking website for UPES Dehradun students. This policy explains what we collect, why, and the controls you have.</p>
      <section><h2>Information we collect</h2><ul>
        <li><b>Account data:</b> name, university email, date of birth (used only to verify age eligibility), and a securely hashed password. We never store plain-text passwords.</li>
        <li><b>Profile data you choose to add:</b> photo, branch, year, campus, bio, interests, hobbies, skills, availability and connection modes.</li>
        <li><b>Activity:</b> likes, matches, messages, notifications, reports and blocks needed to run the service.</li>
        <li><b>Cupid AI Bestie chats:</b> stored so you can see your history. You can clear them at any time. When an AI provider is configured, your messages are sent to that provider to generate replies.</li></ul></section>
      <section><h2>How we use it</h2><ul><li>To show you compatible people and explain why they were recommended.</li><li>To enable messaging, notifications and safety features.</li><li>To keep the community safe, including handling reports.</li></ul></section>
      <section><h2>What others can see</h2><p>Your profile is visible to other eligible students in Discover and Explore unless you turn off visibility in Settings. We never show your email or exact date of birth. Dating mode is available only to verified adults aged 18+. Secret Crush and Mystery never reveal identities without mutual consent.</p></section>
      <section><h2>Your controls</h2><ul><li>Edit your profile any time.</li><li>Hide your profile, online status and “likes you” list.</li><li>Choose who can message you.</li><li>Block and report other users.</li><li>Delete your account to permanently remove your data.</li></ul></section>
      <section><h2>Security</h2><p>We use hashed passwords, HTTP-only session cookies, server-side authorization checks, input validation and rate limiting. No system is perfectly secure, so please use a strong, unique password.</p></section>
      <section><h2>Contact</h2><p>For privacy questions or data requests, reach out to the CampusCupid team through your campus contact.</p></section>
    </Legal>
  );
}
