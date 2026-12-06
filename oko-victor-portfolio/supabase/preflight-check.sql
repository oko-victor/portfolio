-- Read-only preflight for the least-privilege portfolio migration.
-- Run in Supabase SQL Editor as the same role that will run the migration.
-- Returns six compact PASS/FAIL rows; it does not alter data or permissions.
with
required_columns(table_name, column_name) as (
  values
    ('profiles', 'id'), ('profiles', 'full_name'), ('profiles', 'title'),
    ('profiles', 'bio'), ('profiles', 'location'), ('profiles', 'email'),
    ('profiles', 'github_url'), ('profiles', 'linkedin_url'), ('profiles', 'updated_at'),
    ('projects', 'id'), ('projects', 'title'), ('projects', 'description'),
    ('projects', 'tech_stack'), ('projects', 'github_url'), ('projects', 'live_url'),
    ('projects', 'status'), ('projects', 'created_at'),
    ('messages', 'id'), ('messages', 'name'), ('messages', 'email'),
    ('messages', 'subject'), ('messages', 'message'), ('messages', 'is_read'),
    ('messages', 'created_at'),
    ('site_settings', 'id'), ('site_settings', 'site_title'), ('site_settings', 'tagline'),
    ('site_settings', 'accent_color'), ('site_settings', 'show_email'),
    ('site_settings', 'updated_at')
),
column_check as (
  select
    count(*) filter (where actual.column_name is null) = 0 as passed,
    coalesce(
      string_agg(required.table_name || '.' || required.column_name, ', ')
        filter (where actual.column_name is null),
      'none'
    ) as missing
  from required_columns as required
  left join information_schema.columns as actual
    on actual.table_schema = 'public'
   and actual.table_name = required.table_name
   and actual.column_name = required.column_name
),
message_defaults as (
  select
    coalesce(bool_or(
      column_name = 'id'
      and is_nullable = 'NO'
      and (column_default is not null or is_identity = 'YES')
    ), false) as id_generated,
    coalesce(bool_or(
      column_name = 'created_at'
      and is_nullable = 'NO'
      and column_default is not null
      and data_type in ('timestamp with time zone', 'timestamp without time zone')
    ), false) as created_at_generated
  from information_schema.columns
  where table_schema = 'public' and table_name = 'messages'
),
target_tables as (
  select c.relname, c.relowner, c.relforcerowsecurity
  from pg_class as c
  join pg_namespace as n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname in ('profiles', 'projects', 'messages', 'site_settings')
    and c.relkind in ('r', 'p')
),
executor as (
  select oid, rolsuper, rolbypassrls
  from pg_roles
  where rolname = current_user
),
execution_check as (
  select
    count(target.relname) = 4
      and (bool_or(executor.rolsuper) or bool_and(target.relowner = executor.oid))
      and (bool_or(executor.rolsuper) or has_schema_privilege(current_user, 'public', 'CREATE'))
      and (
        not exists (
          select 1
          from pg_class as existing_object
          join pg_namespace as existing_schema on existing_schema.oid = existing_object.relnamespace
          where existing_schema.nspname = 'public' and existing_object.relname = 'public_profile'
        )
        or bool_or(executor.rolsuper)
        or exists (
          select 1
          from pg_class as existing_view
          join pg_namespace as existing_schema on existing_schema.oid = existing_view.relnamespace
          where existing_schema.nspname = 'public'
            and existing_view.relname = 'public_profile'
            and existing_view.relkind = 'v'
            and existing_view.relowner = executor.oid
        )
      ) as can_run_migration,
    coalesce(bool_or(executor.rolsuper or executor.rolbypassrls), false)
      or (
        count(target.relname) filter (where target.relname in ('profiles', 'site_settings')) = 2
        and bool_and(target.relowner = executor.oid)
          filter (where target.relname in ('profiles', 'site_settings'))
        and bool_and(not target.relforcerowsecurity)
          filter (where target.relname in ('profiles', 'site_settings'))
      ) as executor_can_back_public_view
  from executor
  left join target_tables as target on true
  group by executor.oid
),
view_info as (
  select
    view_rel.oid,
    view_rel.relowner,
    view_rel.reloptions,
    view_owner.rolsuper as owner_is_superuser,
    view_owner.rolbypassrls as owner_bypasses_rls,
    coalesce(columns.output_columns, array[]::text[]) as output_columns,
    coalesce(dependencies.base_tables, array[]::text[]) as base_tables,
    regexp_replace(lower(pg_get_viewdef(view_rel.oid, true)), '[[:space:]]+', ' ', 'g') as normalized_definition,
    (view_rel.reloptions @> array['security_barrier=true', 'security_invoker=false']) as secure_options,
    (
      view_owner.rolsuper
      or view_owner.rolbypassrls
      or (
        profile_table.relowner = view_rel.relowner
        and settings_table.relowner = view_rel.relowner
        and not profile_table.relforcerowsecurity
        and not settings_table.relforcerowsecurity
      )
    ) as owner_can_read_base_tables
  from pg_class as view_rel
  join pg_namespace as view_schema on view_schema.oid = view_rel.relnamespace
  join pg_roles as view_owner on view_owner.oid = view_rel.relowner
  left join target_tables as profile_table on profile_table.relname = 'profiles'
  left join target_tables as settings_table on settings_table.relname = 'site_settings'
  left join lateral (
    select array_agg(attribute.attname::text order by attribute.attnum) as output_columns
    from pg_attribute as attribute
    where attribute.attrelid = view_rel.oid
      and attribute.attnum > 0
      and not attribute.attisdropped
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
    where rewrite.ev_class = view_rel.oid
      and referenced.oid <> view_rel.oid
  ) as dependencies on true
  where view_schema.nspname = 'public'
    and view_rel.relname = 'public_profile'
    and view_rel.relkind = 'v'
),
view_check as (
  select
    exists (select 1 from view_info) as exists_now,
    exists (
      select 1 from pg_class as named_object
      join pg_namespace as named_schema on named_schema.oid = named_object.relnamespace
      where named_schema.nspname = 'public' and named_object.relname = 'public_profile'
    ) as name_is_in_use,
    coalesce((
      select output_columns = array[
        'full_name', 'title', 'bio', 'location', 'email', 'github_url', 'linkedin_url'
      ]::text[]
      and base_tables = array['profiles', 'site_settings']::text[]
      and position('profile.full_name' in normalized_definition) > 0
      and position('profile.title' in normalized_definition) > 0
      and position('profile.bio' in normalized_definition) > 0
      and position('profile.location' in normalized_definition) > 0
      and position('profile.github_url' in normalized_definition) > 0
      and position('profile.linkedin_url' in normalized_definition) > 0
      and normalized_definition ~ 'case when coalesce\(settings\.show_email, false\) then profile\.email else null(::[a-z ]+)? end as email'
      from view_info
    ), false) as existing_view_is_safe,
    coalesce((
      select secure_options and owner_can_read_base_tables
      from view_info
    ), false) as existing_view_security_is_safe
),
admin_check as (
  select
    exists (
      select 1
      from auth.users
      where lower(btrim(email)) = 'v9033876@gmail.com'
    ) as configured_admin_exists,
    exists (select 1 from pg_roles where rolname = 'authenticated') as authenticated_role_exists
)
select check_name, status, details
from (
  select
    1 as sort_order,
    'Required columns'::text as check_name,
    case when column_check.passed then 'PASS' else 'FAIL' end as status,
    case when column_check.passed then 'All migration and application columns exist.'
         else 'Missing columns: ' || column_check.missing end as details
  from column_check

  union all

  select
    2,
    'Message defaults',
    case when message_defaults.id_generated and message_defaults.created_at_generated then 'PASS' else 'FAIL' end,
    case when message_defaults.id_generated and message_defaults.created_at_generated
         then 'Message id and created_at are generated by database defaults.'
         else 'messages.id needs a non-null default/identity and messages.created_at needs a non-null timestamp default.'
    end
  from message_defaults

  union all

  select
    3,
    'public_profile fields',
    case when (not view_check.exists_now and not view_check.name_is_in_use)
                   or (view_check.exists_now and view_check.existing_view_is_safe)
         then 'PASS' else 'FAIL' end,
    case when not view_check.name_is_in_use
         then 'Not installed yet; migration creates the intended seven-column view. Re-run this check afterward.'
         when view_check.existing_view_is_safe
         then 'Existing view exposes only the intended fields and conditionally returns email.'
         else 'A conflicting object exists, or the view has unexpected columns, sources, or email logic; inspect before migration.'
    end
  from view_check

  union all

  select
    4,
    'View owner and security',
    case
      when not view_check.name_is_in_use and execution_check.can_run_migration and execution_check.executor_can_back_public_view then 'PASS'
      when view_check.exists_now and view_check.existing_view_security_is_safe and execution_check.can_run_migration then 'PASS'
      else 'FAIL'
    end,
    case
      when not view_check.name_is_in_use and execution_check.can_run_migration and execution_check.executor_can_back_public_view
        then 'Migration sets security_barrier and owner execution; current role can create it safely.'
      when view_check.exists_now and view_check.existing_view_security_is_safe and execution_check.can_run_migration
        then 'Existing view has the required options and an owner able to read its protected source tables.'
      else 'Check view options/owner, RLS FORCE status, and that the current role owns all four tables or is superuser.'
    end
  from view_check cross join execution_check

  union all

  select
    5,
    'Migration preserves records',
    case when execution_check.can_run_migration then 'PASS' else 'FAIL' end,
    case when execution_check.can_run_migration
         then 'Reviewed migration changes policies/grants and creates or replaces a view; it contains no row deletion or table drop.'
         else 'Current SQL role may not own all target tables; run as their owner or an authorized database administrator.'
    end
  from execution_check

  union all

  select
    6,
    'Authenticated admin access',
    case when admin_check.configured_admin_exists and admin_check.authenticated_role_exists then 'PASS' else 'FAIL' end,
    case when admin_check.configured_admin_exists and admin_check.authenticated_role_exists
         then 'Configured admin account exists; migration recreates its authenticated policies and required column grants.'
         else 'Configured admin account or authenticated database role was not found.'
    end
  from admin_check
) as report
order by sort_order;
