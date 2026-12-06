import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SettingsManager from "./SettingsManager";
import { isAdminEmail } from "@/lib/admin";
import { Suspense } from "react";

export default function SettingsPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#090713] p-8 text-white">Loading settings…</main>}>
      <SettingsPageContent />
    </Suspense>
  );
}

async function SettingsPageContent() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminEmail(user.email)) {
    redirect("/admin/login");
  }

  const { data: settings, error } = await supabase
    .from("site_settings")
    .select("id, site_title, tagline, accent_color, show_email, updated_at")
    .eq("id", 1)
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

        <h1 className="mt-6 text-3xl font-bold">Website Settings</h1>

        <p className="mt-2 text-gray-400">
          Manage your portfolio&apos;s general settings.
        </p>

        <div className="mt-10">
          <SettingsManager
            initialSettings={settings}
            initialLoadError={Boolean(error)}
          />
        </div>
      </div>
    </main>
  );
}
