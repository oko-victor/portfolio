import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import { Suspense } from "react";

export default function AdminDashboard() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#090713] p-8 text-white">Loading dashboard…</main>}>
      <AdminDashboardContent />
    </Suspense>
  );
}

async function AdminDashboardContent() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminEmail(user.email)) {
    redirect("/admin/login");
  }

  const [projectsResult, messagesResult, unreadResult] = await Promise.all([
    supabase.from("projects").select("id", { count: "exact", head: true }),
    supabase.from("messages").select("id", { count: "exact", head: true }),
    supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("is_read", false),
  ]);

  const projectCount = projectsResult.count;
  const messageCount = messagesResult.count;

  const cards = [
    {
      title: "Profile Management",
      description: "Manage your personal information and biography.",
      href: "/admin/profile",
      label: "Manage Profile",
    },
    {
      title: "Project Management",
      description: "Add, edit and publish your projects.",
      href: "/admin/projects",
      label: "Manage Projects",
      count: projectsResult.error
        ? "Project count unavailable"
        : `${projectCount ?? 0} projects`,
    },
    {
      title: "Messages",
      description: "Read and respond to messages sent by visitors.",
      href: "/admin/messages",
      label: "Open Messages",
      count: unreadResult.error
        ? "Unread count unavailable"
        : `${unreadResult.count ?? 0} unread`,
    },
    {
      title: "Website Settings",
      description: "Manage your portfolio website settings.",
      href: "/admin/settings",
      label: "Manage Settings",
    },
  ];

  return (
    <main className="min-h-screen bg-[#090713] px-6 py-12 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-purple-400">ADMINISTRATION</p>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="mt-2 text-gray-400">
              Welcome back, Oko Victor.
            </p>
          </div>

          <form action="/admin/logout" method="POST">
            <button
              type="submit"
              className="rounded-lg border border-purple-500/40 px-5 py-3 text-sm hover:bg-purple-600"
            >
              Sign out
            </button>
          </form>
        </div>

        <div className="mb-10 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-purple-500/20 bg-[#151022] p-6">
            <p className="text-gray-400">Total Projects</p>
            <p className="mt-3 text-4xl font-bold text-purple-400">
              {projectsResult.error ? "—" : projectCount ?? 0}
            </p>
            {projectsResult.error && (
              <p role="status" className="mt-2 text-sm text-amber-300">
                Project count is unavailable. Check the projects table and its RLS policies.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-purple-500/20 bg-[#151022] p-6">
            <p className="text-gray-400">Total Messages</p>
            <p className="mt-3 text-4xl font-bold text-purple-400">
              {messagesResult.error ? "—" : messageCount ?? 0}
            </p>
            {messagesResult.error && (
              <p role="status" className="mt-2 text-sm text-amber-300">
                Message count is unavailable. Check the messages table and its RLS policies.
              </p>
            )}
          </div>
        </div>

        <h2 className="mb-5 text-xl font-semibold">Dashboard Sections</h2>

        <div className="grid gap-5 md:grid-cols-2">
          {cards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="group rounded-2xl border border-purple-500/20 bg-[#151022] p-7 transition hover:-translate-y-1 hover:border-purple-400"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xl font-semibold">{card.title}</h3>
                <span className="text-purple-400 transition group-hover:translate-x-1">
                  →
                </span>
              </div>

              <p className="mt-3 text-sm leading-6 text-gray-400">
                {card.description}
              </p>

              {card.count && (
                <p className="mt-4 text-sm text-purple-300">{card.count}</p>
              )}

              <p className="mt-6 text-sm font-semibold text-purple-400">
                {card.label} →
              </p>
            </Link>
          ))}
        </div>

        <p className="mt-12 text-center text-sm text-gray-500">
          Oko Victor Portfolio Administration
        </p>
      </div>
    </main>
  );
}
