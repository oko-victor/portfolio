"use client";

import { useState, FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ContactForm({ accentColor }: { accentColor?: string }) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setSuccess("");
    setError("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    if (String(formData.get("website") ?? "").trim()) {
      setLoading(false);
      return;
    }

    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const subject = String(formData.get("subject") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();

    if (!name || !email || !message) {
      setError("Please complete all required fields.");
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const { error: submissionError } = await supabase.from("messages").insert({
        name,
        email,
        subject,
        message,
        is_read: false,
      });

      if (submissionError) {
        setError("Your message could not be sent. Please try again.");
        return;
      }

      form.reset();
      setSuccess("Your message has been sent successfully!");
    } catch {
      setError("Your message could not be sent. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="contact-website">Leave this field empty</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <label htmlFor="contact-name" className="mb-2 block text-sm text-gray-300">
          Your Name *
        </label>
        <input
          type="text"
          id="contact-name"
          name="name"
          required
          maxLength={100}
          placeholder="Enter your name"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-purple-500"
        />
      </div>

      <div>
        <label htmlFor="contact-email" className="mb-2 block text-sm text-gray-300">
          Your Email *
        </label>
        <input
          type="email"
          id="contact-email"
          name="email"
          required
          maxLength={254}
          placeholder="Enter your email"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-purple-500"
        />
      </div>

      <div>
        <label htmlFor="contact-subject" className="mb-2 block text-sm text-gray-300">
          Subject
        </label>
        <input
          type="text"
          id="contact-subject"
          name="subject"
          maxLength={150}
          placeholder="What would you like to discuss?"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-purple-500"
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="mb-2 block text-sm text-gray-300">
          Your Message *
        </label>
        <textarea
          name="message"
          id="contact-message"
          required
          rows={6}
          maxLength={5000}
          placeholder="Write your message here..."
          className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-purple-500"
        />
      </div>

      {success && (
        <p role="status" className="rounded-lg bg-green-500/10 p-3 text-sm text-green-400">
          {success}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        style={accentColor ? { backgroundColor: accentColor } : undefined}
        className="w-full rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
}
