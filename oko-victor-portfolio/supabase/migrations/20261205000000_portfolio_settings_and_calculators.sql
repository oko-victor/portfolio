create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  site_title text not null default 'Oko Victor Portfolio',
  tagline text not null default 'Aspiring backend developer learning Python and Go.',
  accent_color text not null default '#8b5cf6',
  show_email boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint site_settings_accent_color_hex check (accent_color ~ '^#[0-9A-Fa-f]{6}$')
);

alter table public.site_settings enable row level security;

grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;

drop policy if exists "site_settings_public_read" on public.site_settings;
create policy "site_settings_public_read"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "site_settings_admin_insert" on public.site_settings;
create policy "site_settings_admin_insert"
  on public.site_settings for insert
  to authenticated
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'v9033876@gmail.com');

drop policy if exists "site_settings_admin_update" on public.site_settings;
create policy "site_settings_admin_update"
  on public.site_settings for update
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'v9033876@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'v9033876@gmail.com');

insert into public.site_settings (id)
values (1)
on conflict (id) do nothing;

insert into public.projects (title, description, tech_stack, status, created_at)
select
  'Python Command-Line Calculator',
  'A beginner-friendly command-line calculator built to practice Python functions, loops, numeric input, and error handling. It supports addition, subtraction, multiplication, division, and rejects division by zero.',
  array['Python'],
  'published',
  now()
where not exists (
  select 1 from public.projects where title = 'Python Command-Line Calculator'
);

insert into public.projects (title, description, tech_stack, status, created_at)
select
  'Go Command-Line Calculator',
  'A beginner-friendly command-line calculator built to practice Go functions, loops, numeric input, and error handling. It supports addition, subtraction, multiplication, division, and rejects division by zero.',
  array['Go'],
  'published',
  now()
where not exists (
  select 1 from public.projects where title = 'Go Command-Line Calculator'
);
