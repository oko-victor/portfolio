
# Oko Victor Portfolio

A responsive portfolio for Oko Victor, focused on honest beginner-level work in Python and Go. The site uses Next.js 16, React, Tailwind CSS, and Supabase for public projects, contact messages, profile data, and admin tools.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and add the Supabase project URL and publishable key.
3. Start the development server with `npm run dev` and open `http://localhost:3000`.

Admin pages are under `/admin`; they require the configured Supabase admin account.

## Current implementation status

- The public page reads the profile, published projects, and site settings from Supabase and falls back to honest defaults if optional public data is unavailable.
- Admin dashboard navigation, server-side email checks, profile editing, project management, settings, and the keyboard-accessible message dialog are implemented. Browser-side writes still depend on correctly configured Supabase RLS.
- The contact form submits to the existing `messages` table and includes client validation and a honeypot. Add a production spam control before advertising the public form widely.
- The settings/calculator migration and read-only RLS audit query are in `supabase/`. The migration has not been confirmed against the live database; Victor must run it and inspect the audit output.
- A separate least-privilege migration is prepared at `supabase/migrations/20261206000000_least_privilege_portfolio_access.sql`. It has not been applied remotely. It replaces policies on the four portfolio tables, removes broad API-role table/column/sequence grants, and exposes the public profile through an email-visibility-aware view.
- Source is pushed to GitHub on `main`. The Next.js application is nested in `oko-victor-portfolio/`; use that as Vercel's Root Directory.
- Latest checks: `npx tsc --noEmit` and `npm run lint` pass. `npx next build --webpack` completed and generated 15 routes. `npm run build` (Turbopack) was blocked in this restricted environment when its CSS worker tried to bind a local port. Earlier local HTTP checks returned the visitor page and login page, confirmed signed-out admin redirects and the logout route's redirect, and served `robots.txt`/`sitemap.xml`. `.env.local` returned 404. A fresh production HTTP smoke check could not start in the restricted environment because localhost access was denied.
- Read-only checks using the public key returned zero visible profiles, published projects, settings rows, and messages. Empty results do not prove RLS is configured correctly; review `supabase/audit-rls.sql` before launch.
- Admin login with a real account, authenticated content changes, message modal interactions, and contact submission were not exercised in this pass. The prior handoff reports a successful contact submission, but a new test submission would add a record to your inbox.
- No Vercel project, production URL, or custom domain has been configured yet.

## Supabase setup

If `site_settings` is missing, review `supabase/migrations/20261205000000_portfolio_settings_and_calculators.sql` before running it: besides creating settings, it seeds two calculator projects. Then review `supabase/audit-rls.sql` and run `supabase/migrations/20261206000000_least_privilege_portfolio_access.sql` to normalize policies and reduce API-role privileges. These files do not change the remote database until manually executed. Review the migration's policy replacement and public email-view behavior before applying it.

Never put a Supabase service-role key in this app. `.env.local` is ignored by Git. Only the public URL and publishable key belong in the browser environment.

## Checks

```sh
npx tsc --noEmit
npm run lint
npm run build
```

## Deployment checklist

- Set Vercel's Root Directory to `oko-victor-portfolio` and use the detected Next.js settings.
- Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the host environment.
- Optionally set `NEXT_PUBLIC_SITE_URL` to the production origin; Vercel's deployment host is used when this is omitted.
- Run the settings/calculator migration if it has not already been applied. Confirm it completed before using the settings page.
- Set the production site URL and allowed authentication redirect URLs in Supabase.
- Audit and verify RLS policies using `supabase/audit-rls.sql`.
- Test public contact submission, admin login, sign out, and every admin page after deployment.
- Add the production domain to the deployment provider and verify metadata/social preview output.

The detailed handoff and project history follow below.

---

# Oko Victor Portfolio --- Project Handoff for Codex

**Last updated:** 5 December 2026\
**Project directory in this GitHub repository:** `oko-victor-portfolio/`\
**Local URL:** `http://localhost:3000`\
**Admin URL:** `http://localhost:3000/admin`

This document records the work completed so far, the current technical
setup, known limitations, and the remaining tasks required to finish the
portfolio. Use it as the project brief when continuing development with
Codex.

> The dated notes and checklists below preserve the original handoff.
> The **Current implementation status** section at the top of this README
> is the up-to-date status and supersedes older “proposed” labels below.

------------------------------------------------------------------------

## 1. Project overview

Build a professional, responsive personal portfolio website for **Oko
Victor**, presenting him as an aspiring backend developer.

The portfolio should: - Introduce Victor and his background. - Present
his technical skills and projects honestly. - Let visitors contact him
through a working contact form. - Provide a secure admin dashboard to
manage profile information, projects, visitor messages, and website
settings. - Be deployable publicly when development and security checks
are complete.

### Portfolio identity

  Item                 Value
  -------------------- ---------------------------------------------------
  Name                 Oko Victor
  Professional title   Aspiring Backend Developer
  Location             Nasarawa, Nigeria
  Public email         v9033876@gmail.com
  GitHub               https://github.com/oko-victor
  LinkedIn             https://www.linkedin.com/in/victor-oko-757a21428/
  Visual direction     Dark midnight-purple with electric-violet accents

Phone number was provided during setup but should **not** be published
by default.

### Skills and experience positioning

Skills selected for the portfolio: - Problem solving - Python
programming - Go (Golang) programming - Backend development
fundamentals - Continuous learning

Keep experience claims accurate. Victor has foundational Python and Go
experience; do not describe him as an experienced senior engineer or
invent professional work history.

------------------------------------------------------------------------

## 2. Development environment

The project is a Next.js application using: - Next.js 16.5.0 - React /
TypeScript - Tailwind CSS - ESLint - App Router - `src` directory -
Import alias `@/*` - Supabase for authentication and database

Environment observed during setup: - Ubuntu desktop - zsh shell -
Node.js v26.14.0 - npm 11.21.3 - Node installed under
`~/.local/lib/nodejs/node-v26.14.0-linux-x64` - User does not have sudo
permissions.

### Useful commands

``` bash
cd ~/oko-victor-portfolio
npm run dev
```

Keep the terminal running while testing. Open: - Public site:
`http://localhost:3000` - Admin login:
`http://localhost:3000/admin/login` - Admin dashboard:
`http://localhost:3000/admin`

Stop the dev server with `Ctrl+C`.

Type-check:

``` bash
npx tsc --noEmit
```

If VS Code shows a stale TypeScript import error, use: `Ctrl+Shift+P` →
`TypeScript: Restart TS Server`.

Do not assume an old browser error is still present. Inspect the current
terminal/browser error first. A previous Next.js prerender warning
involved `Date.now()` / `new Date().getFullYear()` on the homepage; the
footer year was changed to the literal `2026`.

------------------------------------------------------------------------

## 3. Supabase setup

A Supabase project was created: - Project name: `oko-victor-portfolio` -
Project URL: `https://bywrbcuudazangjaeeyt.supabase.co`

The project uses `@supabase/supabase-js` and `@supabase/ssr`.

### Environment variables

The project root contains `.env.local` with:

``` env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

The actual publishable key is stored locally and must not be pasted into
chat, committed to Git, or copied into this README. Never expose a
Supabase service-role/secret key in browser code or any `NEXT_PUBLIC_`
variable.

### Supabase client helpers

`src/lib/supabase/client.ts`:

``` ts
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}
```

`src/lib/supabase/server.ts`:

``` ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Cookies are updated by the server when permitted.
          }
        },
      },
    }
  );
}
```

### Database tables created

The following tables exist in Supabase:

#### `public.profiles`

Known columns: - `id` - `full_name` - `title` - `bio` - `location` -
`email` - `github_url` - `linkedin_url` - `updated_at`

The profile `id` is expected to correspond to the authenticated admin
user's ID.

#### `public.projects`

Known columns: - `id` - `title` - `description` - `tech_stack`
(`text[]`) - `github_url` - `live_url` - `status` (`draft` or
`published`) - `created_at`

#### `public.messages`

Known columns: - `id` - `name` - `email` - `subject` - `message` -
`is_read` - `created_at`

#### `public.site_settings` --- proposed, not confirmed as created

A SQL script was supplied to create this table, but it has **not yet
been confirmed as executed**. Codex should check Supabase or ask Victor
to run the SQL before implementing the settings page.

Proposed columns: - `id` integer primary key, fixed to `1` -
`site_title` - `tagline` - `accent_color` - `show_email` - `updated_at`

### Row Level Security

RLS was enabled on `profiles`, `projects`, and `messages`.

Policies were configured with these intended rules: - Public visitors
can read the public profile. - Public visitors can read projects only
when `status = 'published'`. - Admin can manage profile and projects. -
Visitors/anonymous users can insert contact messages. - Only admin can
read, update, and delete messages.

The admin email used in policies and page guards is
`v9033876@gmail.com`.

**Important:** Audit the actual Supabase policies before public
deployment. Do not assume policy names, SQL, or security are correct
just because the application worked locally. Prefer authorization based
on the authenticated user ID or verified JWT claims, and enforce admin
checks server-side. Never rely only on hiding admin links in the UI.

------------------------------------------------------------------------

## 4. Original handoff notes (historical)

The notes in sections 4 and 5 describe the project's earlier state.
Use the current implementation status and section 6 for what is true
now.

### A. Public homepage

File: `src/app/page.tsx`

The homepage has been built with: - Navigation - Hero section - About
section - Skills section - Projects section - Contact section - Footer -
Dark midnight-purple / electric-violet styling

The homepage fetches published projects from Supabase using the server
Supabase helper. The query selects project fields and filters
`status = 'published'`, newest first.

The contact section imports and renders:

``` tsx
import ContactForm from "@/components/ContactForm";
```

The homepage contains some profile text directly in the page. It has
**not yet been confirmed that it reads profile details dynamically from
Supabase**.

### B. Supabase authentication and admin login

File: `src/app/admin/login/page.tsx`

A client login form was created using Supabase browser client and
`signInWithPassword`. It checks the admin email against
`v9033876@gmail.com` and signs out a user who is not the configured
admin.

Admin account email: `v9033876@gmail.com`.

Do not write passwords or authentication secrets into source files or
this README.

### C. Admin dashboard

File: `src/app/admin/page.tsx`

An admin dashboard was built. It checks the authenticated user and
redirects unauthenticated or unauthorized users to `/admin/login`. It
displays counts for projects and messages.

The dashboard originally showed four cards: - Profile Management -
Project Management - Messages - Website Settings

At that stage, some cards displayed "Coming next" and did not navigate
to working management pages.

A replacement dashboard implementation was later proposed, with links
to: - `/admin/profile` - `/admin/projects` - `/admin/messages` -
`/admin/settings`

**The replacement dashboard code has not been confirmed as applied or
tested.** Before changing it, inspect the current file and preserve the
working sign-out implementation. A previously suggested form posting to
`/admin/logout` may not exist in this project. Do not add that route
assumption without verifying it. Use the existing working sign-out
action or implement a proper Supabase sign-out action and redirect.

### D. Project management

Files: - `src/app/admin/projects/page.tsx` -
`src/app/admin/projects/ProjectManager.tsx`

The project management page has been implemented with an admin
authentication guard. The client component supports: - Adding projects -
Editing projects - Project description - Comma-separated tech stack -
GitHub URL - Live URL - Draft / published status - Listing existing
projects - Publishing and deleting projects

The user successfully opened the page and saw: - "Add New Project" -
"Your Projects" - "0 projects" - "No projects yet"

This indicates the page loaded, but no portfolio project has yet been
added and published.

### E. Contact form

File: `src/components/ContactForm.tsx`

A client-side contact form was built. It: - Collects name, email,
subject, and message. - Checks required fields. - Inserts the message
into `public.messages`. - Shows a success or error message. - Resets the
form after a successful submission.

### F. Message submission successfully tested

A test message was submitted through the public homepage and appeared in
the admin inbox.

Test record shown: - Subject: `Portfolio Test` - Sender:
`victor test (v9033876@gmail.com)` - Message:
`Hello, I am testing my portfolio contact form.` - It appeared with a
"New" label and actions such as Mark read, Delete, and Reply by email.

This confirms the basic public contact-form-to-Supabase-to-admin-inbox
flow works.

### G. Messages inbox

File: `src/app/admin/messages/page.tsx`

An admin-only server page was created. It: - Checks the authenticated
user. - Checks the admin email. - Fetches messages ordered newest
first. - Displays sender, subject, date, and message content. - Includes
actions to mark read/unread, delete, and reply by email.

The user reported that clicking message cards did not open a separate
detail view. The message text was visible directly on the card.

A richer implementation was then proposed: - New file
`src/app/admin/messages/MessageInbox.tsx` - Replace
`src/app/admin/messages/page.tsx` to render that client component. -
Clicking a message opens a modal with sender, email, full message, date,
reply, read/unread, and delete controls.

**This modal implementation has NOT been confirmed as applied or
tested.** Inspect current files before proceeding.

Potential implementation concern: the proposed `MessageInbox.tsx`
directly performs update/delete operations from the browser. This is
acceptable only if RLS correctly restricts these operations to the
admin. Verify RLS. A server-action approach can provide stronger
control.

------------------------------------------------------------------------

## 5. Original proposal details (historical)

The following describes acceptance criteria from the original handoff.
The corresponding files have since been added; review the current code
and use section 6 for the remaining account-side checks.

### A. Profile Management

Proposed files: - `src/app/admin/profile/page.tsx` -
`src/app/admin/profile/ProfileManager.tsx`

Intended features: - Load the current admin profile from
`public.profiles`. - Edit full name, title, biography, location, email,
GitHub URL, LinkedIn URL. - Save changes to Supabase using upsert.

Before implementing: 1. Inspect the actual `profiles` table schema and
RLS. 2. Verify whether the `id` column is the Auth user UUID and whether
the profile row exists. 3. Confirm the admin can insert/update their
profile. 4. Connect the public homepage to read and display the saved
profile dynamically. 5. Validate URL fields and email. 6. Do not expose
private phone number.

### B. Click-to-open Messages

Proposed file: - `src/app/admin/messages/MessageInbox.tsx`

Intended features: - Click a message card to open a modal. - Show
complete message details. - Mark read/unread. - Delete message. - Reply
through `mailto:`.

Verify that message cards are keyboard accessible and buttons do not
accidentally trigger the modal. Test opening, closing, read/unread,
deletion, and reply.

### C. Website Settings

Proposed files: - `src/app/admin/settings/page.tsx` -
`src/app/admin/settings/SettingsManager.tsx`

Intended settings: - Website title - Tagline - Accent colour - Show/hide
email setting

Before implementation: 1. Confirm `site_settings` table has been
created. 2. Verify RLS policies. 3. Implement save/load. 4. Connect the
settings to actual homepage metadata and UI where appropriate. Saving
settings alone is not enough if the public site never reads them. 5.
Validate the colour input (hex colour) and reasonable title/tagline
lengths.

### D. Admin dashboard navigation

Ensure all four cards navigate correctly: - Profile Management →
`/admin/profile` - Project Management → `/admin/projects` - Messages →
`/admin/messages` - Website Settings → `/admin/settings`

Preserve the existing login protection and sign-out behavior. Verify all
routes redirect to login when signed out.

------------------------------------------------------------------------

## 6. Remaining work to complete the portfolio

The application features are implemented. Remaining work depends on live
Supabase and hosting configuration:

1. Confirm the four portfolio tables exist. If `site_settings` is
   missing, review and apply
   `supabase/migrations/20261205000000_portfolio_settings_and_calculators.sql`.
   Besides creating settings, it seeds two calculator learning projects.
   Do not run it just to apply security changes when the table already
   exists.
2. Run `supabase/audit-rls.sql` in Supabase SQL Editor and save the
   results. Then review and run
   `supabase/migrations/20261206000000_least_privilege_portfolio_access.sql`.
   It replaces policies on `profiles`, `projects`, `messages`, and
   `site_settings`, restricts anon to public reads and contact inserts,
   removes truncate rights from the API roles, and makes profile email
   conditional on `show_email` through `public_profile`. It changes
   permissions and policies but does not delete table rows. Run the audit
   again afterward and check that only anon can insert messages, anon
   cannot select/update/delete/truncate messages, and authenticated writes
   are still governed by the admin-email policies.
3. Sign in to `/admin/profile` and save the profile. Add at least one
   real project via `/admin/projects`; verify draft and published
   visibility after RLS is confirmed.
4. Import the GitHub repository into Vercel with Root Directory
   `oko-victor-portfolio`. Add the Supabase URL and publishable key in
   Vercel project settings. Never add a service-role key.
5. Add the production URL to Supabase Auth's Site URL and allowed
   redirect URLs, then test login, logout, contact submission, and admin
   data flows on the deployed site.
6. Configure a stronger production spam control for the public contact
   form before promoting it widely. The existing client validation and
   honeypot are basic deterrents, not rate limiting.

The code does not replace verification of remote RLS and database
grants. Do not add projects or claim work that has not actually been
built.

------------------------------------------------------------------------

## 7. Known issue / important caution

A previous dashboard replacement example included:

``` tsx
<form action="/admin/logout" method="POST">
```

Do not assume this route exists. Inspect the existing project and
preserve its actual sign-out mechanism. If no proper sign-out
route/action exists, implement sign-out using the Supabase server client
and redirect to `/admin/login`.

Also, do not overwrite working code blindly. First inspect current
files, then make focused changes. The proposed Profile Management,
Website Settings, and click-to-open Messages code was supplied as a next
step but is not verified as present in the working tree.

------------------------------------------------------------------------

## 8. Instructions for Codex

Please act as a careful coding agent and continue this existing project
rather than rebuilding it from scratch.

1.  Start by inspecting the repository structure and current Git status.
2.  Read this README and inspect the actual implementation, especially:
    -   `src/app/page.tsx`
    -   `src/app/admin/page.tsx`
    -   `src/app/admin/login/page.tsx`
    -   `src/app/admin/projects/page.tsx`
    -   `src/app/admin/projects/ProjectManager.tsx`
    -   `src/app/admin/messages/page.tsx`
    -   `src/components/ContactForm.tsx`
    -   `src/lib/supabase/client.ts`
    -   `src/lib/supabase/server.ts`
    -   `.env.local` (check presence only; do not print or expose secret
        values)
    -   `package.json`
3.  Do not overwrite working pages unnecessarily.
4.  Verify the actual database schema and security policies before
    relying on assumptions.
5.  Finish the admin dashboard, message detail modal, profile
    management, and website settings.
6.  Connect saved profile/settings data to the public homepage where
    intended.
7.  Add at least one real project only after confirming its details with
    Victor; do not invent project claims.
8.  Run type-check, lint, and production build.
9.  Fix errors and test the main flows.
10. Explain each important change and list any manual Supabase or
    deployment steps Victor must perform.

### Important constraints

-   Keep the existing dark midnight-purple/electric-violet design.
-   Keep the code beginner-friendly and maintainable.
-   Use TypeScript types and handle loading/error/empty states.
-   Keep admin-only operations protected by server-side authentication
    and Supabase RLS.
-   Never expose passwords, publishable keys unnecessarily, service-role
    keys, or other secrets.
-   Do not publish Victor's phone number by default.
-   Do not exaggerate his experience or fabricate projects.
-   Prefer complete, tested file updates when changing a page, but
    inspect current code first.
-   Do not claim a task is finished until it has been implemented and
    tested.

------------------------------------------------------------------------

## 9. Original status summary (superseded)

  -----------------------------------------------------------------------
  Area                                Status
  ----------------------------------- -----------------------------------
  Next.js project setup               Done

  Supabase project and client helpers Done

  Supabase Auth admin account         Done

  Admin login page                    Implemented

  Admin dashboard                     Implemented; navigation needs final
                                      verification

  Public homepage                     Implemented

  Public contact form                 Working; test message received

  Supabase messages table             Working

  Admin messages list                 Working

  Click-to-open message modal         Proposed; not confirmed implemented

  Project management                  Implemented; needs real project
                                      data and testing

  Profile management                  Proposed; not confirmed implemented

  Website settings table/page         SQL and code proposed; not
                                      confirmed implemented

  Dynamic homepage profile/settings   Not completed

  Final security audit                Not completed

  Type-check/lint/build final pass    Not confirmed

  GitHub push                         Not confirmed

  Public deployment                   Not completed
  -----------------------------------------------------------------------

**Immediate next step:** Inspect the repository and finish the admin
dashboard and messages modal without breaking the already-working
contact form and project manager. Then complete profile management,
website settings, homepage integration, testing, and deployment.
