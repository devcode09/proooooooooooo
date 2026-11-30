"use client";
import { use } from "react";
import ProfileView from "@/components/pages/ProfileView";

export default function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ProfileView id={id} />;
}
