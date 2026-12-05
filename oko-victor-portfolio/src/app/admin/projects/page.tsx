import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProjectManager from "./ProjectManager";
import { isAdminEmail } from "@/lib/admin";
import { Suspense } from "react";

export default function ProjectsPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#090612] p-8 text-white">Loading project manager…</main>}>
      <ProjectsPageContent />
    </Suspense>
  );
}

async function ProjectsPageContent() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminEmail(user.email)) {
    redirect("/admin/login");
  }

  return <ProjectManager />;
}
