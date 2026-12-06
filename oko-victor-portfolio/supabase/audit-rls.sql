-- Run in the Supabase SQL Editor before deployment. This is read-only.
select
  n.nspname as schema_name,
  c.relname as table_name,
  c.relowner::regrole as table_owner,
  owner_role.rolbypassrls as owner_bypasses_rls,
  owner_role.rolsuper as owner_is_superuser,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
join pg_roles owner_role on owner_role.oid = c.relowner
where n.nspname = 'public'
  and c.relname in ('profiles', 'projects', 'messages', 'site_settings')
order by c.relname;

select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('profiles', 'projects', 'messages', 'site_settings')
order by tablename, policyname;

-- Table-level permissions granted to roles. Review anon and PUBLIC grants
-- carefully, especially on messages and profiles.
select
  table_name,
  grantee,
  privilege_type,
  is_grantable
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('profiles', 'projects', 'messages', 'site_settings')
order by table_name, grantee, privilege_type;

-- Effective API-role privilege matrix, including TRUNCATE and REFERENCES.
select
  role_name,
  table_name,
  has_any_column_privilege(role_name::name, format('public.%I', table_name), 'SELECT') as can_select,
  has_any_column_privilege(role_name::name, format('public.%I', table_name), 'INSERT') as can_insert,
  has_any_column_privilege(role_name::name, format('public.%I', table_name), 'UPDATE') as can_update,
  has_table_privilege(role_name::name, format('public.%I', table_name), 'DELETE') as can_delete,
  has_table_privilege(role_name::name, format('public.%I', table_name), 'TRUNCATE') as can_truncate,
  has_table_privilege(role_name::name, format('public.%I', table_name), 'REFERENCES') as can_reference,
  has_table_privilege(role_name::name, format('public.%I', table_name), 'TRIGGER') as can_create_trigger
from (values ('anon'), ('authenticated')) as roles(role_name)
cross join (values ('profiles'), ('projects'), ('messages'), ('site_settings')) as tables(table_name)
order by role_name, table_name;

-- Column-level grants can expose profile email even when the UI hides it.
select
  table_name,
  column_name,
  grantee,
  privilege_type,
  is_grantable
from information_schema.role_column_grants
where table_schema = 'public'
  and table_name in ('profiles', 'projects', 'messages', 'site_settings')
order by table_name, column_name, grantee, privilege_type;

-- Verify defaults relied on by the public contact form and admin upserts.
select
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default,
  is_identity
from information_schema.columns
where table_schema = 'public'
  and table_name in ('profiles', 'projects', 'messages', 'site_settings')
order by table_name, ordinal_position;

-- Sequence grants for sequences owned by one of the portfolio tables.
select
  tbl.relname as table_name,
  seq_ns.nspname as sequence_schema,
  seq.relname as sequence_name,
  coalesce(grantee.rolname, 'PUBLIC') as grantee,
  acl.privilege_type,
  acl.is_grantable
from pg_class seq
join pg_namespace seq_ns on seq_ns.oid = seq.relnamespace
join pg_depend dep on dep.objid = seq.oid and dep.deptype in ('a', 'i')
join pg_class tbl on tbl.oid = dep.refobjid
join pg_namespace tbl_ns on tbl_ns.oid = tbl.relnamespace
cross join lateral aclexplode(coalesce(seq.relacl, acldefault('S', seq.relowner))) as acl
left join pg_roles grantee on grantee.oid = acl.grantee
where seq.relkind = 'S'
  and tbl_ns.nspname = 'public'
  and tbl.relname in ('profiles', 'projects', 'messages', 'site_settings')
order by table_name, sequence_name, grantee;

select
  role_name,
  sequence_name,
  has_sequence_privilege(role_name::name, sequence_oid, 'USAGE') as can_use,
  has_sequence_privilege(role_name::name, sequence_oid, 'SELECT') as can_read_state,
  has_sequence_privilege(role_name::name, sequence_oid, 'UPDATE') as can_set_value
from (values ('anon'), ('authenticated')) as roles(role_name)
cross join (
  select seq.oid as sequence_oid, format('%I.%I', seq_ns.nspname, seq.relname) as sequence_name
  from pg_class seq
  join pg_namespace seq_ns on seq_ns.oid = seq.relnamespace
  join pg_depend dep on dep.objid = seq.oid and dep.deptype in ('a', 'i')
  join pg_class tbl on tbl.oid = dep.refobjid
  join pg_namespace tbl_ns on tbl_ns.oid = tbl.relnamespace
  where seq.relkind = 'S' and tbl_ns.nspname = 'public'
    and tbl.relname in ('profiles', 'projects', 'messages', 'site_settings')
) as sequences
order by role_name, sequence_name;

-- Default privileges can silently grant broad access to future tables or
-- sequences. Review these entries for the role that owns/migrates the schema.
select
  owner_role.rolname as owner_role,
  schema_ns.nspname as schema_name,
  defaults.defaclobjtype as object_type,
  grantee.rolname as grantee,
  acl.privilege_type,
  acl.is_grantable
from pg_default_acl defaults
join pg_roles owner_role on owner_role.oid = defaults.defaclrole
left join pg_namespace schema_ns on schema_ns.oid = defaults.defaclnamespace
cross join lateral aclexplode(defaults.defaclacl) as acl
left join pg_roles grantee on grantee.oid = acl.grantee
where defaults.defaclnamespace = 'public'::regnamespace
   or defaults.defaclnamespace = 0
order by owner_role, schema_name, object_type, grantee, acl.privilege_type;

-- Verify the email-filtering public view exists and inspect its SQL and grants.
select
  table_name as view_name,
  view_definition
from information_schema.views
where table_schema = 'public' and table_name = 'public_profile';

select
  c.relname as view_name,
  c.relowner::regrole as view_owner,
  owner_role.rolbypassrls as owner_bypasses_rls,
  owner_role.rolsuper as owner_is_superuser,
  c.reloptions as view_options
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
join pg_roles owner_role on owner_role.oid = c.relowner
where n.nspname = 'public' and c.relname = 'public_profile' and c.relkind = 'v';

select
  grantee,
  privilege_type,
  is_grantable
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'public_profile'
order by grantee, privilege_type;

select
  column_name,
  grantee,
  privilege_type,
  is_grantable
from information_schema.role_column_grants
where table_schema = 'public' and table_name = 'public_profile'
order by column_name, grantee, privilege_type;
