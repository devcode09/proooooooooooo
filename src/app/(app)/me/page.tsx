"use client";
import { Spinner } from "@/components/common/ui";
import ProfileView from "@/components/pages/ProfileView";
import { useAuth } from "@/components/Providers";

export default function MyProfilePage() {
  const { user } = useAuth();
  if (!user) return <Spinner />;
  return <ProfileView id={user.id} />;
}
