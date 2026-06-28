-- Rate limiting for edge functions (fixed-window, per-user, per-function)
create table public.function_rate_limits (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  function_name text not null,
  window_start timestamptz not null default date_trunc('minute', now()),
  request_count integer not null default 1
);

-- Composite index for fast lookups on (user_id, function_name, window_start)
create index idx_rate_limits_user_function_window
  on public.function_rate_limits(user_id, function_name, window_start);

-- Unique constraint enables atomic upsert via on conflict
create unique index idx_rate_limits_upsert_key
  on public.function_rate_limits(user_id, function_name, window_start);

alter table public.function_rate_limits enable row level security;
revoke all on public.function_rate_limits from anon, authenticated;

-- Atomic rate-limit check: inserts a row for the current window or increments
-- the counter, then returns whether the request is within the limit.
create or replace function public.check_rate_limit(
  p_user_id uuid,
  p_function_name text,
  p_limit integer default 30
) returns boolean
language plpgsql
security definer
as $$
declare
  current_count integer;
begin
  insert into public.function_rate_limits (user_id, function_name, window_start, request_count)
  values (p_user_id, p_function_name, date_trunc('minute', now()), 1)
  on conflict (user_id, function_name, window_start)
  do update set request_count = function_rate_limits.request_count + 1
  returning request_count into current_count;

  return current_count <= p_limit;
end;
$$;
