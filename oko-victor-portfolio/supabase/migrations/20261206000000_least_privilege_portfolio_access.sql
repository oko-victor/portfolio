-- Least-privilege API access for the portfolio tables.
-- This migration changes grants and RLS policies only; it does not modify
-- or delete portfolio rows. Review the policy replacement note before running.

begin;

do $$
declare
  target_table text;
  policy_row record;
  sequence_row record;
begin
  foreach target_table in array array['profiles', 'projects', 'messages', 'site_settings'] loop
    if to_regclass(format('public.%I', target_table)) is null then
      raise exception 'Required table public.% does not exist', target_table;
    end if;

    -- Replaces existing policies on these four tables with the canonical
    -- policies below, including duplicate policies with inconsistent checks.
    for policy_row in
      select policyname
      from pg_policies
      where schemaname = 'public' and tablename = target_table
    loop
      execute format('drop policy %I on public.%I', policy_row.policyname, target_table);
    end loop;

    execute format('alter table public.%I enable row level security', target_table);
    execute format('revoke all privileges on table public.%I from public, anon, authenticated', target_table);

    -- Table-level REVOKE does not reliably remove separately granted column
    -- privileges, so clear those explicitly as well.
    for policy_row in
      select column_name
      from information_schema.columns
      where table_schema = 'public' and table_name = target_table
    loop
      execute format(
        'revoke all privileges (%I) on table public.%I from public, anon, authenticated',
        policy_row.column_name,
        target_table
      );
    end loop;
  end loop;

  -- Clear API-role privileges on sequences owned by these tables. Regrant
  -- USAGE only where inserts need a generated sequence value.
  for sequence_row in
    select distinct seq_ns.nspname as schema_name, seq.relname as sequence_name,
           tbl.relname as table_name
    from pg_class seq
    join pg_namespace seq_ns on seq_ns.oid = seq.relnamespace
    join pg_depend dep on dep.objid = seq.oid and dep.deptype in ('a', 'i')
    join pg_class tbl on tbl.oid = dep.refobjid
    join pg_namespace tbl_ns on tbl_ns.oid = tbl.relnamespace
    where seq.relkind = 'S'
      and tbl_ns.nspname = 'public'
      and tbl.relname in ('profiles', 'projects', 'messages', 'site_settings')
  loop
    execute format('revoke all privileges on sequence %I.%I from public, anon, authenticated',
                   sequence_row.schema_name, sequence_row.sequence_name);

    if sequence_row.table_name = 'messages' then
      execute format('grant usage on sequence %I.%I to anon',
                     sequence_row.schema_name, sequence_row.sequence_name);
    end if;
    if sequence_row.table_name in ('profiles', 'projects', 'site_settings') then
      execute format('grant usage on sequence %I.%I to authenticated',
                     sequence_row.schema_name, sequence_row.sequence_name);
    end if;
  end loop;
end;
$$;

-- Visitors may read only the columns used to render public portfolio content.
-- In particular, this avoids exposing an unexpected future private profile
-- column through table-level SELECT grants.
grant select (id, title, description, tech_stack, github_url, live_url, status, created_at)
  on table public.projects to anon;
grant select (id, site_title, tagline, accent_color, show_email)
  on table public.site_settings to anon;

-- The current contact form inserts these values; generated ID/time and the
-- read flag remain controlled by their database defaults or existing payload.
grant insert (name, email, subject, message, is_read) on table public.messages to anon;

-- The view owner reads the base tables and returns only public profile
-- fields. Email is NULL unless the singleton site setting enables it. This
-- prevents direct anonymous access to profile rows and honors show_email.
create or replace view public.public_profile
with (security_barrier = true, security_invoker = false)
as
select
  profile.full_name,
  profile.title,
  profile.bio,
  profile.location,
  case when coalesce(settings.show_email, false) then profile.email else null end as email,
  profile.github_url,
  profile.linkedin_url
from public.profiles as profile
left join public.site_settings as settings on settings.id = 1;

revoke all privileges on table public.public_profile from public, anon, authenticated;
do $$
declare
  view_column record;
begin
  for view_column in
    select column_name
    from information_schema.columns
    where table_schema = 'public' and table_name = 'public_profile'
  loop
    execute format(
      'revoke all privileges (%I) on table public.public_profile from public, anon, authenticated',
      view_column.column_name
    );
  end loop;
end;
$$;
grant select on table public.public_profile to anon, authenticated;

-- Logged-in users receive only columns and operations used by the admin UI.
-- RLS limits protected rows to the configured admin email; public table reads
-- still expose only the explicitly selected public columns above.
grant select (id, full_name, title, bio, location, email, github_url, linkedin_url, updated_at)
  on table public.profiles to authenticated;
grant insert (id, full_name, title, bio, location, email, github_url, linkedin_url, updated_at)
  on table public.profiles to authenticated;
grant update (full_name, title, bio, location, email, github_url, linkedin_url, updated_at)
  on table public.profiles to authenticated;

grant select (id, title, description, tech_stack, github_url, live_url, status, created_at)
  on table public.projects to authenticated;
grant insert (title, description, tech_stack, github_url, live_url, status)
  on table public.projects to authenticated;
grant update (title, description, tech_stack, github_url, live_url, status)
  on table public.projects to authenticated;
grant delete on table public.projects to authenticated;

grant select (id, name, email, subject, message, is_read, created_at)
  on table public.messages to authenticated;
grant update (is_read) on table public.messages to authenticated;
grant delete on table public.messages to authenticated;

grant select (id, site_title, tagline, accent_color, show_email, updated_at)
  on table public.site_settings to authenticated;
grant insert (id, site_title, tagline, accent_color, show_email, updated_at)
  on table public.site_settings to authenticated;
grant update (site_title, tagline, accent_color, show_email, updated_at)
  on table public.site_settings to authenticated;

-- Published projects and settings are public; profiles are admin-only and
-- are exposed to visitors only through public.public_profile above.
create policy projects_public_published_read
  on public.projects for select to anon, authenticated
  using (status = 'published');

create policy site_settings_public_read
  on public.site_settings for select to anon, authenticated
  using (true);

-- Contact form: public insert only. No anonymous SELECT, UPDATE, DELETE,
-- TRUNCATE, or sequence write privilege is granted.
create policy messages_visitor_insert
  on public.messages for insert to anon
  with check (true);

-- Admin policies use one normalized comparison everywhere.
create policy profiles_admin_manage
  on public.profiles for all to authenticated
  using (lower(btrim(coalesce(auth.jwt() ->> 'email', ''))) = 'v9033876@gmail.com')
  with check (lower(btrim(coalesce(auth.jwt() ->> 'email', ''))) = 'v9033876@gmail.com');

create policy projects_admin_manage
  on public.projects for all to authenticated
  using (lower(btrim(coalesce(auth.jwt() ->> 'email', ''))) = 'v9033876@gmail.com')
  with check (lower(btrim(coalesce(auth.jwt() ->> 'email', ''))) = 'v9033876@gmail.com');

create policy messages_admin_manage
  on public.messages for all to authenticated
  using (lower(btrim(coalesce(auth.jwt() ->> 'email', ''))) = 'v9033876@gmail.com')
  with check (lower(btrim(coalesce(auth.jwt() ->> 'email', ''))) = 'v9033876@gmail.com');

create policy site_settings_admin_manage
  on public.site_settings for all to authenticated
  using (lower(btrim(coalesce(auth.jwt() ->> 'email', ''))) = 'v9033876@gmail.com')
  with check (lower(btrim(coalesce(auth.jwt() ->> 'email', ''))) = 'v9033876@gmail.com');

commit;
