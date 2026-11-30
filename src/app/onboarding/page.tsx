"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Logo, Spinner } from "@/components/common/ui";
import ProfileForm from "@/components/forms/ProfileForm";
import { useAuth } from "@/components/Providers";

export default function OnboardingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && !user) router.replace("/login?next=/onboarding"); }, [loading, user, router]);
  if (loading || !user) return <div className="grid min-h-screen place-items-center"><Spinner /></div>;
  return (
    <div className="bg-aurora min-h-screen px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <div className="mb-4 flex justify-center"><Logo size="lg" /></div>
          <h1 className="text-3xl font-extrabold">Let&apos;s build your profile, <span className="text-gradient">{user.fullName.split(" ")[0]}</span></h1>
          <p className="mt-2 text-mute">The more you share, the better your campus matches. You can edit everything later.</p>
        </div>
        <ProfileForm mode="onboarding" />
      </div>
    </div>
  );
}
