-- Remove the MCP integration: its RPCs, private helpers, tables and the mcp_user role.
--
-- custom_access_token_hook stays as a pass-through. Supabase Auth calls it for every
-- access token while the hook is enabled in Authentication > Hooks, so dropping it
-- here would break sign-in. Disable the hook first, then drop the function in a
-- later migration.
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object('claims', coalesce(event -> 'claims', '{}'::jsonb));
$$;

revoke all on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
grant execute on function public.custom_access_token_hook(jsonb) to service_role;

-- Drop every MCP function by its current signature, including any overloads.
do $$
declare
  fn regprocedure;
begin
  for fn in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'public' and (
        p.proname like 'mcp\_%'
        or p.proname in (
          'authorize_mcp_client',
          'list_mcp_authorizations',
          'set_mcp_authorization_access',
          'revoke_mcp_authorization'
        )
      ))
      or (n.nspname = 'private' and (
        p.proname like 'mcp\_%'
        or p.proname in ('has_mcp_access', 'require_mcp_access')
      ))
  loop
    execute format('drop function %s', fn);
  end loop;
end;
$$;

drop table if exists private.mcp_idempotency_keys;
drop table if exists private.mcp_authorizations;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'mcp_user') then
    revoke mcp_user from authenticator;
    revoke all on schema public from mcp_user;
    revoke all on all tables in schema public from mcp_user;
    revoke all on all sequences in schema public from mcp_user;
    drop role mcp_user;
  end if;
end;
$$;
