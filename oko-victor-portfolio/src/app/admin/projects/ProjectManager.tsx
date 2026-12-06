"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Project = {
  id: string;
  title: string;
  description: string | null;
  tech_stack: string[] | null;
  github_url: string | null;
  live_url: string | null;
  status: "draft" | "published";
};

const emptyForm = {
  title: "",
  description: "",
  tech_stack: "",
  github_url: "",
  live_url: "",
  status: "draft" as "draft" | "published",
};

export default function ProjectManager() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const [supabase] = useState(createClient);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setLoadError(false);

    try {
      const { data, error } = await supabase
        .from("projects")
        .select("id, title, description, tech_stack, github_url, live_url, status, created_at")
        .order("created_at", { ascending: false });

      if (error) {
        setLoadError(true);
        setNotice("Could not load projects. Check the projects table and its RLS policies.");
      } else {
        setProjects((data ?? []) as Project[]);
      }
    } catch {
      setLoadError(true);
      setNotice("Could not load projects. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    let cancelled = false;

    async function fetchProjects() {
      try {
        const { data, error } = await supabase
          .from("projects")
          .select("id, title, description, tech_stack, github_url, live_url, status, created_at")
          .order("created_at", { ascending: false });

        if (cancelled) return;
        if (error) {
          setLoadError(true);
          setNotice("Could not load projects. Check the projects table and its RLS policies.");
        } else {
          setProjects((data ?? []) as Project[]);
        }
      } catch {
        if (cancelled) return;
        setLoadError(true);
        setNotice("Could not load projects. Please check your connection and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchProjects();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  function updateField(
    field: keyof typeof emptyForm,
    value: string
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function editProject(project: Project) {
    setEditingId(project.id);

    setForm({
      title: project.title,
      description: project.description ?? "",
      tech_stack: project.tech_stack?.join(", ") ?? "",
      github_url: project.github_url ?? "",
      live_url: project.live_url ?? "",
      status: project.status,
    });

    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setNotice("");
  }

  async function saveProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");

    const title = form.title.trim();
    const description = form.description.trim();
    const githubUrl = form.github_url.trim();
    const liveUrl = form.live_url.trim();
    const validUrl = (value: string) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:";
      } catch {
        return false;
      }
    };

    if (!title) {
      setNotice("Enter a project title.");
      return;
    }
    if (!validUrl(githubUrl) || !validUrl(liveUrl)) {
      setNotice("Project links must be valid http or https URLs.");
      return;
    }

    const projectData = {
      title,
      description,
      tech_stack: form.tech_stack
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      github_url: githubUrl || null,
      live_url: liveUrl || null,
      status: form.status,
    };

    setSaving(true);
    try {
      const result = editingId
        ? await supabase
            .from("projects")
            .update(projectData)
            .eq("id", editingId)
            .select("id")
            .maybeSingle()
        : await supabase
            .from("projects")
            .insert(projectData)
            .select("id")
            .maybeSingle();

      if (result.error || !result.data) {
        setNotice("Could not save the project. Check the projects table and its RLS policies.");
      } else {
        const successMessage = editingId ? "Project updated successfully!" : "Project added successfully!";
        resetForm();
        await loadProjects();
        setNotice(successMessage);
      }
    } catch {
      setNotice("Could not save the project. Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProject(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project?"
    );

    if (!confirmed) return;

    try {
      const { data, error } = await supabase
        .from("projects")
        .delete()
        .eq("id", id)
        .select("id")
        .maybeSingle();

      if (error || !data) {
        setNotice("Could not delete project. Check your access and the projects table RLS policies.");
      } else {
        await loadProjects();
        setNotice("Project deleted successfully!");
      }
    } catch {
      setNotice("Could not delete project. Please check your connection and try again.");
    }
  }

  async function toggleStatus(project: Project) {
    const newStatus =
      project.status === "published" ? "draft" : "published";

    try {
      const { data, error } = await supabase
        .from("projects")
        .update({ status: newStatus })
        .eq("id", project.id)
        .select("id")
        .maybeSingle();

      if (error || !data) {
        setNotice("Could not update project. Check your access and the projects table RLS policies.");
      } else {
        await loadProjects();
        setNotice(
          newStatus === "published"
            ? "Project published!"
            : "Project moved back to drafts."
        );
      }
    } catch {
      setNotice("Could not update project. Please check your connection and try again.");
    }
  }

  return (
    <main className="min-h-screen bg-[#090612] px-5 py-8 text-white md:px-10">
      <div className="mx-auto max-w-6xl">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-violet-400">
              Oko Victor
            </p>
            <h1 className="mt-2 text-3xl font-bold">
              Project Management
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Add, edit, publish and manage your projects.
            </p>
          </div>

          <Link
            href="/admin"
            className="rounded-lg border border-white/15 px-5 py-2 text-sm hover:border-violet-400 hover:text-violet-300"
          >
            ← Dashboard
          </Link>
        </header>

        <section className="mb-10 rounded-2xl border border-violet-500/20 bg-[#130d20] p-6">
          <h2 className="mb-6 text-xl font-bold">
            {editingId ? "Edit Project" : "Add New Project"}
          </h2>

          <form onSubmit={saveProject} className="space-y-5">

            <div>
              <label htmlFor="project-title" className="mb-2 block text-sm text-gray-300">
                Project title *
              </label>
              <input
                required
                id="project-title"
                maxLength={120}
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="e.g. Personal Finance Tracker"
                className="w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label htmlFor="project-description" className="mb-2 block text-sm text-gray-300">
                Description
              </label>
              <textarea
                id="project-description"
                maxLength={2000}
                rows={4}
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Describe what your project does..."
                className="w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label htmlFor="project-tech-stack" className="mb-2 block text-sm text-gray-300">
                Technologies (separate with commas)
              </label>
              <input
                id="project-tech-stack"
                maxLength={300}
                value={form.tech_stack}
                onChange={(e) => updateField("tech_stack", e.target.value)}
                placeholder="Python, Go, PostgreSQL"
                className="w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-violet-500"
              />
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="project-github-url" className="mb-2 block text-sm text-gray-300">
                  GitHub URL
                </label>
                <input
                  id="project-github-url"
                  type="url"
                  maxLength={300}
                  value={form.github_url}
                  onChange={(e) => updateField("github_url", e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label htmlFor="project-live-url" className="mb-2 block text-sm text-gray-300">
                  Live project URL
                </label>
                <input
                  id="project-live-url"
                  type="url"
                  maxLength={300}
                  value={form.live_url}
                  onChange={(e) => updateField("live_url", e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="project-status" className="mb-2 block text-sm text-gray-300">
                Visibility
              </label>
              <select
                id="project-status"
                value={form.status}
                onChange={(e) =>
                  updateField("status", e.target.value as "draft" | "published")
                }
                className="w-full rounded-lg border border-white/10 bg-[#090612] px-4 py-3 outline-none focus:border-violet-500"
              >
                <option value="draft">Draft (Private)</option>
                <option value="published">Published (Public)</option>
              </select>
            </div>

            {notice && (
              <p role="status" className="rounded-lg bg-violet-500/10 p-3 text-sm text-violet-200">
                {notice}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-violet-600 px-6 py-3 font-semibold hover:bg-violet-500 disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Project"
                    : "Add Project"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-white/20 px-6 py-3 hover:border-violet-400"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold">Your Projects</h2>
            <span className="text-sm text-gray-400">
              {projects.length} project(s)
            </span>
          </div>

          {loading ? (
            <p className="text-gray-400">Loading projects...</p>
          ) : loadError ? (
            <div role="alert" className="rounded-xl border border-red-500/20 bg-[#130d20] p-8 text-center text-red-200">
              Could not load projects. Check your Supabase connection and project table policies, then reload this page.
            </div>
          ) : projects.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#130d20] p-8 text-center text-gray-400">
              No projects yet. Add your first project above.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {projects.map((project) => (
                <article
                  key={project.id}
                  className="rounded-2xl border border-violet-500/20 bg-[#130d20] p-6"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold">
                      {project.title}
                    </h3>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs ${
                        project.status === "published"
                          ? "bg-green-500/10 text-green-300"
                          : "bg-yellow-500/10 text-yellow-300"
                      }`}
                    >
                      {project.status}
                    </span>
                  </div>

                  <p className="mb-4 text-sm leading-6 text-gray-400">
                    {project.description || "No description provided."}
                  </p>

                  <div className="mb-5 flex flex-wrap gap-2">
                    {project.tech_stack?.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md bg-violet-500/10 px-2 py-1 text-xs text-violet-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => editProject(project)}
                      className="rounded-lg border border-white/15 px-3 py-2 text-sm hover:border-violet-400"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => toggleStatus(project)}
                      className="rounded-lg border border-white/15 px-3 py-2 text-sm hover:border-violet-400"
                    >
                      {project.status === "published" ? "Unpublish" : "Publish"}
                    </button>

                    <button
                      onClick={() => deleteProject(project.id)}
                      className="rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-300 hover:bg-red-500/10"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
