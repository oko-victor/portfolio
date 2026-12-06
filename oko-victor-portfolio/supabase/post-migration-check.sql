-- Read-only verification of the least-privilege portfolio migration.
-- Returns exactly one PASS/FAIL row for each check.
with
rls_check as (
  select
    count(c.oid) = 4 and bool_and(coalesce(c.relrowsecurity, false)) as passed,
    coalesce(string_agg(expected.table_name, ', ')
      filter (where c.oid is null or not c.relrowsecurity), 'none') as failed_tables
  from (values ('profiles'), ('projects'), ('messages'), ('site_settings')) as expected(table_name)
  left join pg_namespace as n on n.nspname = 'public'
  left join pg_class as c on c.relnamespace = n.oid
    and c.relname = expected.table_name and c.relkind in ('r', 'p')
),
message_check as (
  select
    not coalesce(has_any_column_privilege('anon'::name, to_regclass('public.messages')::oid, 'SELECT'), false)
      and not coalesce(has_any_column_privilege('anon'::name, to_regclass('public.messages')::oid, 'UPDATE'), false)
      and not coalesce(has_table_privilege('anon'::name, to_regclass('public.messages')::oid, 'DELETE'), false) as private_access_blocked,
    coalesce(has_any_column_privilege('anon'::name, to_regclass('public.messages')::oid, 'INSERT'), false)
      and exists (
        select 1
        from pg_policies
        where schemaname = 'public'
          and tablename = 'messages'
          and policyname = 'messages_visitor_insert'
          and permissive = 'PERMISSIVE'
          and cmd = 'INSERT'
          and roles @> array['anon']::name[]
          and with_check = 'true'
      ) as contact_insert_allowed
),
view_info as (
  select
    v.oid,
    v.relowner,
    coalesce(v.reloptions, array[]::text[]) as reloptions,
    owner_role.rolname as owner_name,
    owner_role.rolsuper as owner_is_superuser,
    owner_role.rolbypassrls as owner_bypasses_rls,
    coalesce(columns.output_columns, array[]::text[]) as output_columns,
    coalesce(dependencies.base_tables, array[]::text[]) as base_tables,
    regexp_replace(lower(pg_get_viewdef(v.oid, true)), '[[:space:]]+', ' ', 'g') as view_definition,
    profile.oid as profiles_oid,
    profile.relowner as profiles_owner,
    profile.relforcerowsecurity as profiles_force_rls,
    settings.oid as settings_oid,
    settings.relowner as settings_owner,
    settings.relforcerowsecurity as settings_force_rls
  from pg_class as v
  join pg_namespace as view_schema on view_schema.oid = v.relnamespace
  join pg_roles as owner_role on owner_role.oid = v.relowner
  left join pg_class as profile on profile.relname = 'profiles'
    and profile.relnamespace = view_schema.oid and profile.relkind in ('r', 'p')
  left join pg_class as settings on settings.relname = 'site_settings'
    and settings.relnamespace = view_schema.oid and settings.relkind in ('r', 'p')
  left join lateral (
    select array_agg(a.attname::text order by a.attnum) as output_columns
    from pg_attribute as a
    where a.attrelid = v.oid and a.attnum > 0 and not a.attisdropped
  ) as columns on true
  left join lateral (
    select array_agg(distinct referenced.relname::text order by referenced.relname::text) as base_tables
    from pg_rewrite as rewrite
    join pg_depend as dependency
      on dependency.classid = 'pg_rewrite'::regclass
     and dependency.objid = rewrite.oid
     and dependency.refclassid = 'pg_class'::regclass
     and dependency.deptype = 'n'
    join pg_class as referenced on referenced.oid = dependency.refobjid
    where rewrite.ev_class = v.oid and referenced.oid <> v.oid
  ) as dependencies on true
  where view_schema.nspname = 'public'
    and v.relname = 'public_profile'
    and v.relkind = 'v'
),
view_check as (
  select
    exists (select 1 from view_info) as view_exists,
    coalesce((
      select
        output_columns = array[
          'full_name', 'title', 'bio', 'location', 'email', 'github_url', 'linkedin_url'
        ]::text[]
        and base_tables = array['profiles', 'site_settings']::text[]
        and position('profile.full_name' in view_definition) > 0
        and position('profile.title' in view_definition) > 0
        and position('profile.bio' in view_definition) > 0
        and position('profile.location' in view_definition) > 0
        and position('profile.github_url' in view_definition) > 0
        and position('profile.linkedin_url' in view_definition) > 0
        and view_definition ~ 'case when coalesce\(settings\.show_email, false\) then profile\.email else null(::[a-z ]+)? end as email'
      from view_info
    ), false)
      and coalesce((
        select has_table_privilege('anon'::name, oid, 'SELECT')
        from view_info
      ), false) as public_view_is_allowlisted,
    coalesce((
      select
        reloptions @> array['security_barrier=true', 'security_invoker=false']
        and (
          owner_is_superuser
          or owner_bypasses_rls
          or (
            relowner = profiles_owner
            and relowner = settings_owner
            and not profiles_force_rls
            and not settings_force_rls
          )
        )
        and has_table_privilege(owner_name::name, profiles_oid, 'SELECT')
        and has_table_privilege(owner_name::name, settings_oid, 'SELECT')
      from view_info
    ), false) as owner_and_security_are_safe
),
profile_table_check as (
  select not coalesce(
    has_any_column_privilege('anon'::name, to_regclass('public.profiles')::oid, 'SELECT'),
    false
  ) as direct_read_blocked
)
select check_name, status, details
from (
  select
    1 as sort_order,
    'RLS enabled on all portfolio tables'::text as check_name,
    case when rls_check.passed then 'PASS' else 'FAIL' end as status,
    case when rls_check.passed then 'RLS is enabled on profiles, projects, messages, and site_settings.'
         else 'RLS is missing or disabled on: ' || rls_check.failed_tables end as details
  from rls_check

  union all

  select
    2,
    'Anonymous message privacy',
    case when message_check.private_access_blocked then 'PASS' else 'FAIL' end,
    case when message_check.private_access_blocked
         then 'anon has no message SELECT, UPDATE, or DELETE privilege.'
         else 'anon still has a message SELECT, UPDATE, or DELETE privilege.'
    end
  from message_check

  union all

  select
    3,
    'Anonymous contact submission',
    case when message_check.contact_insert_allowed then 'PASS' else 'FAIL' end,
    case when message_check.contact_insert_allowed
         then 'anon has INSERT access and the visitor insert policy is present.'
         else 'The anon INSERT grant or messages_visitor_insert policy is missing or does not allow inserts.'
    end
  from message_check

  union all

  select
    4,
    'Public profile view allowlist',
    case when view_check.public_view_is_allowlisted then 'PASS' else 'FAIL' end,
    case when view_check.public_view_is_allowlisted
         then 'anon can read only the seven intended view columns; email is conditional on show_email.'
         else 'The view is missing, has unexpected columns/sources/email logic, or anon cannot read it.'
    end
  from view_check

  union all

  select
    5,
    'Public profile view owner and security',
    case when view_check.owner_and_security_are_safe then 'PASS' else 'FAIL' end,
    case when view_check.owner_and_security_are_safe
         then 'The view has security_barrier=true, security_invoker=false, and an owner that can safely read its source tables.'
         else 'The view options or owner privileges are unsafe or the view does not exist.'
    end
  from view_check

  union all

  select
    6,
    'Anonymous direct profile access blocked',
    case when profile_table_check.direct_read_blocked then 'PASS' else 'FAIL' end,
    case when profile_table_check.direct_read_blocked
         then 'anon has no direct SELECT privilege on public.profiles.'
         else 'anon still has direct SELECT privilege on public.profiles.'
    end
  from profile_table_check
) as report
order by sort_order;
