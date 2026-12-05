import ContactForm from "@/components/ContactForm";
import {
  getPublicPortfolioData,
  safeExternalUrl,
} from "@/lib/portfolio-data";
import { Suspense, type CSSProperties } from "react";

const skills = [
  {
    number: "01",
    name: "Python Programming",
    description: "Writing programs and developing practical problem-solving solutions.",
    level: "Developing",
  },
  {
    number: "02",
    name: "Go (Golang)",
    description: "Building foundational applications and exploring Go programming.",
    level: "Developing",
  },
  {
    number: "03",
    name: "Problem Solving",
    description: "Breaking down complex challenges and approaching them logically.",
    level: "Core strength",
  },
  {
    number: "04",
    name: "Backend Development",
    description: "Learning to build the logic and systems that power applications.",
    level: "Learning",
  },
  {
    number: "05",
    name: "Continuous Learning",
    description: "Exploring new technologies and constantly improving my abilities.",
    level: "Core strength",
  },
];

export default function Home() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#080817] p-8 text-white">Loading portfolio…</main>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const { profile, projects, settings, projectsUnavailable } =
    await getPublicPortfolioData();
  const name = profile.full_name || "Oko Victor";
  const bioParagraphs = (profile.bio ||
    "I am an aspiring backend developer from Nasarawa, Nigeria. I am developing my programming skills through Python and Go, and enjoy solving problems by building useful software.")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const githubUrl = safeExternalUrl(profile.github_url);
  const linkedinUrl = safeExternalUrl(profile.linkedin_url);
  const email = settings.show_email ? profile.email : null;

  return (
    <main
      className="min-h-screen overflow-hidden bg-[#080817] text-white selection:bg-violet-500/40"
      style={{ "--portfolio-accent": settings.accent_color } as CSSProperties}
    >

      {/* NAVIGATION */}
      <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#080817]/85 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="#" className="text-2xl font-black tracking-tight">
            OKO<span className="text-violet-400">.</span>
          </a>

          <div className="hidden items-center gap-9 text-sm text-gray-400 md:flex">
            <a href="#about" className="transition hover:text-violet-400">About</a>
            <a href="#skills" className="transition hover:text-violet-400">Skills</a>
            <a href="#projects" className="transition hover:text-violet-400">Projects</a>
            <a href="#contact" className="transition hover:text-violet-400">Contact</a>
          </div>

          <details className="relative md:hidden">
            <summary className="cursor-pointer list-none rounded-full border border-white/15 px-4 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400">
              Menu
            </summary>
            <div className="absolute right-0 top-12 z-50 grid min-w-44 gap-1 rounded-xl border border-white/10 bg-[#101027] p-2 shadow-xl">
              <a href="#about" className="rounded-lg px-3 py-2 text-sm text-gray-300 hover:bg-white/5">About</a>
              <a href="#skills" className="rounded-lg px-3 py-2 text-sm text-gray-300 hover:bg-white/5">Skills</a>
              <a href="#projects" className="rounded-lg px-3 py-2 text-sm text-gray-300 hover:bg-white/5">Projects</a>
              <a href="#contact" className="rounded-lg px-3 py-2 text-sm text-gray-300 hover:bg-white/5">Contact</a>
            </div>
          </details>

          <a
            href="#contact"
            style={{ borderColor: settings.accent_color, color: settings.accent_color }}
            className="rounded-full border border-violet-400/40 px-5 py-2.5 text-sm font-medium text-violet-300 transition hover:bg-violet-500 hover:text-white"
          >
            Let&apos;s talk ↗
          </a>
        </nav>
      </header>

      {/* HERO */}
      <section className="relative flex min-h-[720px] items-center">
        <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-violet-600/20 blur-[130px]" />
        <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-purple-600/15 blur-[130px]" />

        <div className="relative mx-auto w-full max-w-7xl px-6 py-28">
          <div className="max-w-4xl">
            <div className="mb-9 inline-flex items-center gap-3 rounded-full border border-violet-400/20 bg-violet-500/[0.08] px-5 py-2.5 text-sm text-violet-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-violet-400" />
              Backend Development · Technology · Innovation
            </div>

            <p className="mb-4 text-lg text-gray-400">Hello, I&apos;m</p>

            <h1 className="text-6xl font-black tracking-tight sm:text-7xl md:text-8xl lg:text-9xl">
              {name}<span className="portfolio-accent">.</span>
            </h1>

            <h2 className="mt-7 text-2xl font-bold leading-tight text-gray-200 sm:text-3xl md:text-4xl">
              {profile.title || "Aspiring Backend Developer"}
              <span className="portfolio-accent"> & </span>
              Tech Innovator
            </h2>

            <p className="mt-8 max-w-2xl text-lg leading-9 text-gray-400">
              {settings.tagline}
            </p>

            <div className="mt-11 flex flex-wrap gap-5">
              <a
                href="#projects"
                className="rounded-xl bg-gradient-to-r from-violet-600 to-purple-500 px-8 py-4 font-bold shadow-lg shadow-violet-600/20 transition hover:-translate-y-1 hover:shadow-violet-500/40"
              >
                Explore my work →
              </a>

              <a
                href="#contact"
                className="rounded-xl border border-white/15 bg-white/[0.03] px-8 py-4 font-semibold transition hover:border-violet-400/60 hover:text-violet-300"
              >
                Contact me
              </a>
            </div>

            <div className="mt-16 flex flex-wrap gap-8 border-t border-white/10 pt-9 text-sm text-gray-400">
              <span>📍 {profile.location || "Nasarawa, Nigeria"}</span>
              <span>💻 Python & Golang</span>
              <span>🚀 Always learning</span>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="border-y border-white/[0.06] bg-[#101027]">
        <div className="mx-auto grid max-w-7xl gap-14 px-6 py-28 md:grid-cols-2">
          <div>
            <p className="mb-5 text-sm font-bold uppercase tracking-[0.35em] text-violet-400">
              About me
            </p>

            <h2 className="text-5xl font-black leading-tight sm:text-6xl">
              Curious mind.
              <br />
              <span className="bg-gradient-to-r from-violet-400 to-purple-300 bg-clip-text text-transparent">
                Problem solver.
              </span>
              <br />
              Future innovator.
            </h2>
          </div>

          <div className="space-y-6 text-lg leading-9 text-gray-400">
            <p>
              {bioParagraphs[0] || `My name is ${name}. I am building my skills through practice and continuous learning.`}
            </p>
            {bioParagraphs.slice(1).map((paragraph, index) => (
              <p key={`${index}-${paragraph.slice(0, 20)}`}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>

      {/* SKILLS */}
      <section id="skills" className="relative mx-auto max-w-7xl px-6 py-28">
        <div className="mb-16">
          <p className="mb-5 text-sm font-bold uppercase tracking-[0.35em] text-violet-400">
            What I bring
          </p>

          <h2 className="text-5xl font-black sm:text-6xl">
            Skills & strengths<span className="text-violet-400">.</span>
          </h2>

          <p className="mt-5 max-w-xl text-lg leading-8 text-gray-400">
            Technologies and abilities I am developing as I grow
            in software engineering.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => (
            <article
              key={skill.number}
              className="group rounded-2xl border border-white/[0.08] bg-[#11112a] p-8 transition duration-300 hover:-translate-y-2 hover:border-violet-400/50 hover:shadow-xl hover:shadow-violet-900/20"
            >
              <div className="mb-9 flex items-center justify-between">
                <span className="text-3xl font-black text-violet-400/50">
                  {skill.number}
                </span>

                <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1.5 text-xs text-violet-300">
                  {skill.level}
                </span>
              </div>

              <h3 className="mb-4 text-xl font-bold transition group-hover:text-violet-300">
                {skill.name}
              </h3>

              <p className="leading-8 text-gray-400">
                {skill.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* PROJECTS */}
      <section id="projects" className="border-y border-white/[0.06] bg-[#101027]">
        <div className="mx-auto max-w-7xl px-6 py-28">
          <div className="mb-16">
            <p className="mb-5 text-sm font-bold uppercase tracking-[0.35em] text-violet-400">
              My journey
            </p>

            <h2 className="text-5xl font-black sm:text-6xl">
              Projects & practice<span className="text-violet-400">.</span>
            </h2>

            <p className="mt-5 max-w-xl text-lg leading-8 text-gray-400">
              Explore projects I have built, technologies I have used,
              and solutions I am developing.
            </p>
          </div>

          {projects.length > 0 ? (
            <div className="grid gap-7 md:grid-cols-2">
              {projects.map((project, index) => (
                <article
                  key={project.id}
                  className="group rounded-2xl border border-white/[0.08] bg-[#0b0b20] p-9 transition duration-300 hover:-translate-y-2 hover:border-violet-400/50"
                >
                  <div className="mb-12 flex items-center justify-between">
                    <span className="text-5xl font-black text-violet-400/30">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="rounded-full border border-green-400/20 bg-green-400/10 px-4 py-2 text-xs text-green-300">
                      Published
                    </span>
                  </div>

                  <h3 className="mb-5 text-2xl font-bold transition group-hover:text-violet-300">
                    {project.title}
                  </h3>

                  <p className="mb-9 min-h-20 leading-8 text-gray-400">
                    {project.description || "Project details coming soon."}
                  </p>

                  <div className="mb-8 flex flex-wrap gap-2">
                    {(project.tech_stack ?? []).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-lg border border-violet-400/20 bg-violet-500/10 px-4 py-2 text-sm font-medium text-violet-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-5 border-t border-white/10 pt-6">
                    {safeExternalUrl(project.github_url) && (
                      <a
                        href={safeExternalUrl(project.github_url) ?? undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-gray-300 transition hover:text-violet-400"
                      >
                        GitHub ↗
                      </a>
                    )}

                    {safeExternalUrl(project.live_url) && (
                      <a
                        href={safeExternalUrl(project.live_url) ?? undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-gray-300 transition hover:text-violet-400"
                      >
                        Live Demo ↗
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : projectsUnavailable ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#0b0b20] px-8 py-16 text-center">
              <h3 className="mb-4 text-2xl font-bold">Projects are temporarily unavailable</h3>
              <p className="mx-auto max-w-lg leading-8 text-gray-400">
                Please check back soon. You can still contact me about my work and learning projects.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/[0.08] bg-[#0b0b20] px-8 py-16 text-center">
              <div className="mb-5 text-5xl">🚀</div>

              <h3 className="mb-4 text-2xl font-bold">
                Projects coming soon
              </h3>

              <p className="mx-auto max-w-lg leading-8 text-gray-400">
                I am currently working on projects and practical
                solutions. Check back soon to see what I have built.
              </p>
            </div>
          )}

          <p className="mt-10 text-sm text-gray-500">
            More projects will be added as I continue building.
          </p>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="mx-auto max-w-7xl px-6 py-28">
        <div className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-violet-600/20 via-[#15112d] to-[#0b0b20] p-9 sm:p-16">
          <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-violet-500/20 blur-[100px]" />

          <div className="relative grid gap-12 md:grid-cols-2">
            <div>
              <p className="mb-6 text-sm font-bold uppercase tracking-[0.35em] text-violet-300">
                Get in touch
              </p>

              <h2 className="text-5xl font-black leading-tight sm:text-6xl">
                Have an idea?
                <br />
                <span className="bg-gradient-to-r from-violet-400 to-purple-200 bg-clip-text text-transparent">
                  Let&apos;s build something.
                </span>
              </h2>

              <p className="mt-8 max-w-xl text-lg leading-9 text-gray-400">
                I am open to opportunities, collaborations,
                professional connections, and conversations about technology.
                Send me a message and let&apos;s connect.
              </p>

              <div className="mt-12 space-y-5 border-t border-white/10 pt-8">
                {email && (
                  <a href={`mailto:${email}`} className="block text-gray-300 transition hover:text-violet-400">
                    Email: {email}
                  </a>
                )}

                {githubUrl && <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-gray-300 transition hover:text-violet-400"
                >
                  GitHub ↗
                </a>}

                {linkedinUrl && <a
                  href={linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-gray-300 transition hover:text-violet-400"
                >
                  LinkedIn ↗
                </a>}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#080817]/70 p-6 sm:p-8">
              <h3 className="mb-6 text-2xl font-bold">
                Send me a message
              </h3>

              <ContactForm accentColor={settings.accent_color} />
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/[0.07] px-6 py-9">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 text-sm text-gray-500 sm:flex-row">
          <p>© 2026 Oko Victor. All rights reserved.</p>
          <p>Designed with purpose. Built with technology.</p>
        </div>
      </footer>
    </main>
  );
}
