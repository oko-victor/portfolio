import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import MessageInbox from "./MessageInbox";
import { isAdminEmail } from "@/lib/admin";
import { Suspense } from "react";

export default function MessagesPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#090713] p-8 text-white">Loading inbox…</main>}>
      <MessagesPageContent />
    </Suspense>
  );
}

async function MessagesPageContent() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminEmail(user.email)) {
    redirect("/admin/login");
  }

  const { data: messages, error } = await supabase
    .from("messages")
    .select("id, name, email, subject, message, is_read, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <main className="min-h-screen bg-[#090713] p-8 text-white">
        Could not load messages. Please check your Supabase connection.
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#090713] px-6 py-12 text-white">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/admin"
          className="text-sm text-purple-400 hover:text-purple-300"
        >
          ← Back to Dashboard
        </Link>

        <h1 className="mt-6 text-3xl font-bold">Messages Inbox</h1>

        <p className="mt-2 text-gray-400">
          Read and manage messages sent through your portfolio.
        </p>

        <div className="mt-10">
          <MessageInbox initialMessages={messages ?? []} />
        </div>
      </div>
    </main>
  );
}
