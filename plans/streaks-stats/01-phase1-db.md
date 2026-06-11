# Phase 1 — DB Foundation

> **Status:** 🔲 Pending
> **Supabase project:** `nvpkgrqfzrcwgigztymp`

---

## Migrations (run in order)

### 001 — `habits.best_streak`

```sql
alter table public.habits
  add column best_streak integer not null default 0;
```

### 002 — `habit_logs.completed_at`

```sql
alter table public.habit_logs
  add column completed_at timestamptz null;
```

> Used for time-of-day analytics. Populated on insert via trigger below.

### 003 — Update streak trigger to maintain `best_streak` + set `completed_at`

```sql
create or replace function public.update_habit_streak()
returns trigger language plpgsql security definer as $$
declare
  streak_count integer := 0;
  check_date date := current_date;
  habit_id_val uuid := coalesce(new.habit_id, old.habit_id);
begin
  -- Count consecutive days from today backward
  loop
    exit when not exists (
      select 1 from public.habit_logs
      where habit_id = habit_id_val
        and completed_date = check_date
    );
    streak_count := streak_count + 1;
    check_date := check_date - 1;
  end loop;

  -- Update current_streak and best_streak atomically
  update public.habits
  set
    current_streak = streak_count,
    best_streak = greatest(best_streak, streak_count)
  where id = habit_id_val;

  -- Set completed_at on insert
  if TG_OP = 'INSERT' then
    new.completed_at = now();
    return new;
  end if;

  return old;
end;
$$;
```

> Trigger already exists as `on_habit_log_change` — function replacement is enough.
> The `before insert` path sets `completed_at` automatically.
> `greatest()` ensures `best_streak` never decreases.

### 004 — Score trigger on `habit_logs` insert/delete

```sql
create or replace function public.update_profile_score()
returns trigger language plpgsql security definer as $$
begin
  if TG_OP = 'INSERT' then
    update public.profiles
    set total_score = total_score + 10
    where id = new.user_id;
    return new;
  elsif TG_OP = 'DELETE' then
    update public.profiles
    set total_score = greatest(0, total_score - 10)
    where id = old.user_id;
    return old;
  end if;
end;
$$;

create trigger on_habit_log_score
  after insert or delete on public.habit_logs
  for each row execute procedure public.update_profile_score();
```

> +10 points per habit completion, -10 on undo. Floor at 0.

### 005 — Score trigger on `tasks` completion toggle

```sql
create or replace function public.update_profile_score_on_task()
returns trigger language plpgsql security definer as $$
begin
  -- completed: false → true
  if old.is_completed = false and new.is_completed = true then
    update public.profiles
    set total_score = total_score + 5
    where id = new.user_id;
  -- completed: true → false (undo)
  elsif old.is_completed = true and new.is_completed = false then
    update public.profiles
    set total_score = greatest(0, total_score - 5)
    where id = new.user_id;
  end if;
  return new;
end;
$$;

create trigger on_task_completion_score
  after update of is_completed on public.tasks
  for each row execute procedure public.update_profile_score_on_task();
```

> +5 per task completion. Priority multiplier can be added later.

---

## TypeScript Types Regeneration

After all migrations:

```bash
npx supabase gen types typescript \
  --project-id nvpkgrqfzrcwgigztymp \
  > src/app/shared/types/database.types.ts
```

---

## Checklist

- [ ] Migration 001 — `habits.best_streak`
- [ ] Migration 002 — `habit_logs.completed_at`
- [ ] Migration 003 — Updated streak trigger
- [ ] Migration 004 — Score trigger (habits)
- [ ] Migration 005 — Score trigger (tasks)
- [ ] Regenerate TypeScript types
