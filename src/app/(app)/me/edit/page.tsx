"use client";
import { Pencil } from "lucide-react";
import { PageHeader } from "@/components/common/ui";
import ProfileForm from "@/components/forms/ProfileForm";

export default function EditProfilePage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Edit Profile" subtitle="Update how you appear on CampusCupid." icon={<Pencil className="h-5 w-5" />} />
      <ProfileForm mode="edit" />
    </div>
  );
}
