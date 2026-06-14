-- Defense in depth: keep the view scoped to the caller even if RLS is ever disabled
create or replace view public.calendar_connection_status
with (security_invoker = true) as
  select user_id, provider, google_email, scopes, created_at, updated_at
  from public.calendar_connections
  where user_id = auth.uid();
