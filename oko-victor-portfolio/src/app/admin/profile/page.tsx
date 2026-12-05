import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ProfileManager from "./ProfileManager";
import { isAdminEmail } from "@/lib/admin";
import { Suspense } from "react";

export default function ProfilePage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#090713] p-8 text-white">Loading profile…</main>}>
      <ProfilePageContent />
    </Suspense>
  );
}

async function ProfilePageContent() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminEmail(user.email)) {
    redirect("/admin/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, title, bio, location, email, github_url, linkedin_url")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="min-h-screen bg-[#090713] px-6 py-12 text-white">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/admin"
          className="text-sm text-purple-400 hover:text-purple-300"
        >
          ← Back to Dashboard
        </Link>

        <h1 className="mt-6 text-3xl font-bold">Profile Management</h1>

        <p className="mt-2 text-gray-400">
          Update your professional information.
        </p>

        <div className="mt-10">
          <ProfileManager
            userId={user.id}
            initialProfile={profile}
            initialLoadError={Boolean(error)}
          />
        </div>
      </div>
    </main>
  );
}
