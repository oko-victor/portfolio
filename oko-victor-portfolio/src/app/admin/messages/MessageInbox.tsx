"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Message = {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
};

function safeMailto(email: string, subject?: string) {
  const address = email.trim();
  if (!/^[^\s@/?#<>]+@[a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)+$/i.test(address)) {
    return null;
  }

  const encodedAddress = encodeURIComponent(address).replace("%40", "@");
  const subjectPart = subject
    ? `?subject=${encodeURIComponent(subject)}`
    : "";
  return `mailto:${encodedAddress}${subjectPart}`;
}

export default function MessageInbox({
  initialMessages,
}: {
  initialMessages: Message[];
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [selected, setSelected] = useState<Message | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [supabase] = useState(createClient);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const isDialogOpen = selected !== null;
  const selectedEmailHref = selected
    ? safeMailto(selected.email)
    : null;
  const selectedReplyHref = selected
    ? safeMailto(selected.email, `Re: ${selected.subject || "Your message"}`)
    : null;

  async function toggleRead(message: Message) {
    const newStatus = !message.is_read;
    setLoading(true);
    setNotice("");

    try {
      const { data, error } = await supabase
        .from("messages")
        .update({ is_read: newStatus })
        .eq("id", message.id)
        .select("id")
        .maybeSingle();

      if (error || !data) {
        setNotice("Could not update the message. Check your access and message table RLS policies.");
        return;
      }

      const updated = { ...message, is_read: newStatus };
      setMessages((current) =>
        current.map((item) => (item.id === message.id ? updated : item))
      );
      setSelected((current) =>
        current?.id === message.id ? updated : current
      );
    } catch {
      setNotice("Could not update the message. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function deleteMessage(message: Message) {
    if (!window.confirm("Are you sure you want to delete this message?")) return;

    setLoading(true);
    setNotice("");

    try {
      const { data, error } = await supabase
        .from("messages")
        .delete()
        .eq("id", message.id)
        .select("id")
        .maybeSingle();

      if (error || !data) {
        setNotice("Could not delete the message. Check your access and message table RLS policies.");
        return;
      }

      setMessages((current) => current.filter((item) => item.id !== message.id));
      setSelected((current) => current?.id === message.id ? null : current);
    } catch {
      setNotice("Could not delete the message. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function openMessage(message: Message, trigger: HTMLElement) {
    returnFocusRef.current = trigger;
    setSelected(message);
    setNotice("");
    if (!message.is_read) void toggleRead(message);
  }

  useEffect(() => {
    if (!isDialogOpen) return;

    closeButtonRef.current?.focus();
    function handleDialogKeys(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelected(null);
        return;
      }

      if (event.key !== "Tab") return;
      const dialog = closeButtonRef.current?.closest('[role="dialog"]');
      const focusableElements = dialog?.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusableElements?.length) return;

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", handleDialogKeys);

    return () => {
      document.removeEventListener("keydown", handleDialogKeys);
      returnFocusRef.current?.focus();
    };
  }, [isDialogOpen]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Your Messages</h2>
          <p className="mt-1 text-sm text-gray-400">
            Open a message to read it in full.
          </p>
        </div>
        <p className="text-sm text-purple-300" aria-live="polite">
          {messages.filter((message) => !message.is_read).length} unread
        </p>
      </div>

      {notice && (
        <p role="status" className="mb-5 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-300">
          {notice}
        </p>
      )}

      {messages.length === 0 ? (
        <div className="rounded-xl border border-purple-500/20 bg-[#151022] p-8 text-center text-gray-400">
          No messages have been received yet.
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((message) => (
            <article
              key={message.id}
              className="rounded-xl border border-purple-500/20 bg-[#151022] p-6 transition hover:border-purple-400"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={(event) => openMessage(message, event.currentTarget)}
                      className="text-left font-semibold hover:text-purple-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-400"
                    >
                      {message.subject || "No subject"}
                    </button>
                    {!message.is_read && (
                      <span className="rounded-full bg-purple-600/20 px-3 py-1 text-xs text-purple-300">
                        New
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-gray-400">
                    From: {message.name} ({message.email})
                  </p>
                  <p className="mt-3 line-clamp-2 text-sm text-gray-300">
                    {message.message}
                  </p>
                  <time className="mt-3 block text-xs text-gray-500" dateTime={message.created_at}>
                    {new Date(message.created_at).toLocaleString()}
                  </time>
                </div>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={(event) => openMessage(message, event.currentTarget)}
                  className="text-sm text-purple-400 hover:text-purple-300"
                >
                  Open message →
                </button>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void toggleRead(message)}
                  className="rounded-lg border border-purple-500/30 px-3 py-2 text-xs hover:bg-purple-600/20 disabled:opacity-50"
                >
                  {message.is_read ? "Mark unread" : "Mark read"}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void deleteMessage(message)}
                  className="rounded-lg border border-red-500/30 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="message-dialog-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-purple-500/30 bg-[#151022] p-6 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-purple-400">MESSAGE DETAILS</p>
                <h2 id="message-dialog-title" className="mt-2 text-2xl font-bold">
                  {selected.subject || "No subject"}
                </h2>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg px-3 py-2 text-gray-400 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-400"
                aria-label="Close message details"
              >
                ✕
              </button>
            </div>

            <div className="mt-7 space-y-3 border-b border-purple-500/20 pb-6 text-sm">
              <p><span className="text-gray-400">From: </span>{selected.name}</p>
              <p>
                <span className="text-gray-400">Email: </span>
                {selectedEmailHref ? (
                  <a className="underline" href={selectedEmailHref}>{selected.email}</a>
                ) : selected.email}
              </p>
              <p>
                <span className="text-gray-400">Received: </span>
                <time dateTime={selected.created_at}>{new Date(selected.created_at).toLocaleString()}</time>
              </p>
            </div>

            <div className="py-7">
              <h3 className="mb-3 font-semibold">Message</h3>
              <p className="whitespace-pre-wrap leading-7 text-gray-300">{selected.message}</p>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-purple-500/20 pt-6">
              {selectedReplyHref ? (
                <a
                  href={selectedReplyHref}
                  className="rounded-lg bg-purple-600 px-5 py-3 text-sm font-semibold hover:bg-purple-500"
                >
                  Reply by email
                </a>
              ) : (
                <span className="rounded-lg border border-white/10 px-5 py-3 text-sm text-gray-400">
                  Reply unavailable: invalid email address
                </span>
              )}
              <button
                type="button"
                disabled={loading}
                onClick={() => void toggleRead(selected)}
                className="rounded-lg border border-purple-500/30 px-5 py-3 text-sm hover:bg-purple-600/20 disabled:opacity-50"
              >
                {selected.is_read ? "Mark unread" : "Mark read"}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void deleteMessage(selected)}
                className="rounded-lg border border-red-500/30 px-5 py-3 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50"
              >
                Delete message
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
