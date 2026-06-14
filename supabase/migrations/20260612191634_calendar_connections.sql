create table public.calendar_connections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  provider text not null default 'google',
  google_email text,
  scopes text,
  refresh_token text not null,
  access_token text,
  access_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.calendar_connections enable row level security;
revoke all on public.calendar_connections from anon, authenticated;

create policy "own connection readable" on public.calendar_connections
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own connection deletable" on public.calendar_connections
  for delete to authenticated using ((select auth.uid()) = user_id);

create view public.calendar_connection_status
with (security_invoker = true) as
  select user_id, provider, google_email, scopes, created_at, updated_at
  from public.calendar_connections;

grant select on public.calendar_connection_status to authenticated;
grant delete on public.calendar_connections to authenticated;

create trigger set_calendar_connections_updated_at
  before update on public.calendar_connections
  for each row execute function public.set_updated_at();

create table public.oauth_states (
  state uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('web','native')),
  created_at timestamptz not null default now()
);

alter table public.oauth_states enable row level security;
revoke all on public.oauth_states from anon, authenticated;
