-- security_invoker view checks base-table privileges as the caller.
-- Column-level SELECT grant exposes status columns only; token columns stay service-role-only.
grant select (user_id, provider, google_email, scopes, created_at, updated_at)
  on public.calendar_connections to authenticated;
