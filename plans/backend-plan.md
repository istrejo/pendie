# Backend Plan — Pendie (Supabase)

> Project: **Mastery Habits** (`nvpkgrqfzrcwgigztymp`)
> Audited: 2026-06-10

---

## Current Schema Audit

### Tables

#### `profiles`
| Column | Type | Default | Notes |
|--------|------|---------|-------|
| `id` | `uuid` | — | FK → `auth.users.id` |
| `username` | `text` | null | nullable |
| `total_score` | `int4` | `0` | gamification |
| `theme_preference` | enum | `'system'` | `light \| dark \| system` |
| `pomodoro_work_duration` | `int4` | `25` | minutes |
| `pomodoro_short_break` | `int4` | `5` | minutes |
| `pomodoro_long_break` | `int4` | `15` | minutes |
| `created_at` | `timestamptz` | `now()` | |
| `updated_at` | `timestamptz` | `now()` | |

#### `habits`
| Column | Type | Default | Notes |
|--------|------|---------|-------|
| `id` | `uuid` | `gen_random_uuid()` | PK |
| `user_id` | `uuid` | — | FK → `profiles.id` |
| `title` | `text` | — | |
| `color` | `text` | null | hex color string |
| `frequency` | enum | `'daily'` | `daily \| weekly` |
| `is_active` | `bool` | `true` | soft delete |
| `current_streak` | `int4` | `0` | days in a row |
| `created_at` / `updated_at` | `timestamptz` | `now()` | |

#### `habit_logs` ✅ exists
| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `habit_id` | `uuid` | FK → `habits.id` |
| `user_id` | `uuid` | FK → `profiles.id` |
| `completed_date` | `date` | one row per habit per day |
| `created_at` / `updated_at` | `timestamptz` | |

#### `tasks`
| Column | Type | Default | Notes |
|--------|------|---------|-------|
| `id` | `uuid` | `gen_random_uuid()` | PK |
| `user_id` | `uuid` | — | FK → `profiles.id` |
| `title` | `text` | — | |
| `description` | `text` | null | |
| `priority` | enum | `'medium'` | `low \| medium \| high` |
| `due_date` | `timestamptz` | null | filter for Today View |
| `is_completed` | `bool` | `false` | |
| `completed_at` | `timestamptz` | null | set on toggle |
| `parent_id` | `uuid` | null | FK → `tasks.id` (sub-tasks) |
| `created_at` / `updated_at` | `timestamptz` | `now()` | |

---

## Gap Analysis

### ❌ Missing columns

| Table | Column | Type | Why needed |
|-------|--------|------|-----------|
| `tasks` | `tag` | `text nullable` | Today View shows task tags (Work, Personal, etc.) |

### ❌ Missing triggers & functions

| What | Why |
|------|-----|
| `handle_new_user()` trigger on `auth.users` INSERT | Auto-creates `profiles` row — without it, signup creates user in auth but no profile row |
| `handle_updated_at()` trigger on all tables | Auto-updates `updated_at` on every row change |
| `update_habit_streak()` trigger on `habit_logs` INSERT/DELETE | Keeps `habits.current_streak` accurate without manual calculation |

### ❌ Missing RLS policies

RLS is **enabled** on all tables but policies need to be verified/created. Each table needs at minimum:

| Table | Required policies |
|-------|-------------------|
| `profiles` | SELECT own, UPDATE own |
| `habits` | SELECT own, INSERT own, UPDATE own, DELETE own |
| `habit_logs` | SELECT own, INSERT own, DELETE own |
| `tasks` | SELECT own, INSERT own, UPDATE own, DELETE own |

### ❌ Missing Angular services

| Service | Path | Methods |
|---------|------|---------|
| `HabitsService` | `core/services/habits/habits.service.ts` | `getHabitsForDate(date)`, `toggleCompletion(habitId, date)`, `createHabit(data)` |
| `TasksService` | `core/services/tasks/tasks.service.ts` | `getTasksForDate(date)`, `toggleCompletion(taskId)`, `createTask(data)` |
| `ProfilesService` | `core/services/profiles/profiles.service.ts` | `getProfile()`, `updateProfile(data)` |

### ❌ Missing store wiring

| What | Gap |
|------|-----|
| `AuthStore` | Not created — needed to expose `userId()` signal to all stores/services |
| `HabitsStore.loadHabits(date)` | Currently uses mock data; needs to call `HabitsService` |
| `TasksStore.loadTasks(date)` | Currently uses mock data; needs to call `TasksService` |
| `selectedDate` → store filtering | `DateSliderComponent` emits date but stores don't react to it |

### ✅ Already correct

- `habit_logs` exists — habit toggles have a real persistence target
- `tasks.parent_id` exists — sub-task support ready
- `profiles.pomodoro_*` columns — Pomodoro settings are in DB
- `profiles.theme_preference` enum matches ThemeService behavior
- `tasks.priority` enum `low | medium | high` matches UI badges
- `habits.frequency` enum `daily | weekly` ready for future weekly habits
- RLS is enabled on all tables

---

## Migration Plan (ordered)

Run migrations in this exact order. Each is a separate `.sql` file.

### Migration 001 — `updated_at` trigger function

```sql
-- Reusable trigger function for all tables
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Apply to each table
create trigger on_habits_updated
  before update on public.habits
  for each row execute procedure public.handle_updated_at();

create trigger on_habit_logs_updated
  before update on public.habit_logs
  for each row execute procedure public.handle_updated_at();

create trigger on_tasks_updated
  before update on public.tasks
  for each row execute procedure public.handle_updated_at();

create trigger on_profiles_updated
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();
```

### Migration 002 — auto-create profile on signup

```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

> **Critical:** Without this, every new signup gets an auth user but no profile row. All FK constraints from habits/tasks → profiles.id will fail.

### Migration 003 — RLS policies

```sql
-- profiles
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- habits
create policy "Users can view own habits"
  on public.habits for select
  using (auth.uid() = user_id);

create policy "Users can insert own habits"
  on public.habits for insert
  with check (auth.uid() = user_id);

create policy "Users can update own habits"
  on public.habits for update
  using (auth.uid() = user_id);

create policy "Users can delete own habits"
  on public.habits for delete
  using (auth.uid() = user_id);

-- habit_logs
create policy "Users can view own habit logs"
  on public.habit_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own habit logs"
  on public.habit_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own habit logs"
  on public.habit_logs for delete
  using (auth.uid() = user_id);

-- tasks
create policy "Users can view own tasks"
  on public.tasks for select
  using (auth.uid() = user_id);

create policy "Users can insert own tasks"
  on public.tasks for insert
  with check (auth.uid() = user_id);

create policy "Users can update own tasks"
  on public.tasks for update
  using (auth.uid() = user_id);

create policy "Users can delete own tasks"
  on public.tasks for delete
  using (auth.uid() = user_id);
```

### Migration 004 — add `tag` column to tasks

```sql
alter table public.tasks
  add column tag text null;

comment on column public.tasks.tag is 'Optional freeform label, e.g. Work, Personal';
```

### Migration 005 — unique constraint on `habit_logs`

```sql
-- Prevent duplicate log entries for same habit + date
alter table public.habit_logs
  add constraint habit_logs_habit_id_completed_date_key
  unique (habit_id, completed_date);
```

### Migration 006 — streak update trigger

```sql
create or replace function public.update_habit_streak()
returns trigger
language plpgsql
security definer
as $$
declare
  streak_count integer := 0;
  check_date date := current_date;
begin
  -- Recalculate streak from today backwards
  loop
    exit when not exists (
      select 1 from public.habit_logs
      where habit_id = coalesce(new.habit_id, old.habit_id)
        and completed_date = check_date
    );
    streak_count := streak_count + 1;
    check_date := check_date - 1;
  end loop;

  update public.habits
    set current_streak = streak_count
  where id = coalesce(new.habit_id, old.habit_id);

  return coalesce(new, old);
end;
$$;

create trigger on_habit_log_change
  after insert or delete on public.habit_logs
  for each row execute procedure public.update_habit_streak();
```

---

## Angular Services Plan

### `AuthStore` (`store/auth.store.ts`)

```typescript
// State
interface AuthState {
  session: Session | null;
  loading: boolean;
}

// Computed
userId: computed(() => store.session()?.user.id ?? null)
isAuthenticated: computed(() => store.session() !== null)

// Methods
loadSession(): Promise<void>        // called in app.component.ts
signOut(): Promise<void>
```

### `HabitsService` (`core/services/habits/habits.service.ts`)

```typescript
// All calls use auth.uid() via Supabase RLS — no manual user_id filtering needed

getHabitsForDate(date: Date): Promise<HabitWithCompletion[]>
  // SELECT habits.*, habit_logs.id as log_id
  // FROM habits
  // LEFT JOIN habit_logs ON habits.id = habit_logs.habit_id
  //   AND habit_logs.completed_date = date::date
  // WHERE habits.is_active = true

toggleCompletion(habitId: string, date: Date): Promise<void>
  // If log exists → DELETE FROM habit_logs WHERE habit_id = ? AND completed_date = ?
  // If no log → INSERT INTO habit_logs (habit_id, user_id, completed_date) VALUES (...)

createHabit(data: CreateHabitDto): Promise<Habit>
updateHabit(id: string, data: Partial<Habit>): Promise<Habit>
deleteHabit(id: string): Promise<void>   // sets is_active = false
```

### `TasksService` (`core/services/tasks/tasks.service.ts`)

```typescript
getTasksForDate(date: Date): Promise<Task[]>
  // WHERE due_date::date = date::date OR (due_date IS NULL AND is_completed = false)
  // ORDER BY is_completed ASC, priority DESC

toggleCompletion(taskId: string): Promise<void>
  // UPDATE tasks SET is_completed = !current, completed_at = now() or null

createTask(data: CreateTaskDto): Promise<Task>
updateTask(id: string, data: Partial<Task>): Promise<Task>
deleteTask(id: string): Promise<void>
```

### `ProfilesService` (`core/services/profiles/profiles.service.ts`)

```typescript
getProfile(): Promise<Profile>
updateProfile(data: Partial<Profile>): Promise<Profile>
```

---

## Store Updates

### `HabitsStore`

```typescript
// New state
interface HabitsState {
  habits: HabitWithCompletion[];   // replaces separate habitCompletions map
  selectedDate: Date;
  isLoading: boolean;
  error: string | null;
}

// New methods
loadHabitsForDate(date: Date): Promise<void>   // calls HabitsService
toggleHabitCompletion(habitId: string): Promise<void>  // calls service, then reloads or patches optimistically
```

### `TasksStore`

```typescript
// New state
interface TasksState {
  tasks: Task[];
  selectedDate: Date;
  isLoading: boolean;
  error: string | null;
}

// New methods
loadTasksForDate(date: Date): Promise<void>
toggleTaskCompletion(taskId: string): Promise<void>
createTask(data: CreateTaskDto): Promise<void>
```

---

## Auth Guard

Create `core/guards/auth.guard.ts`:

```typescript
export const authGuard: CanActivateFn = () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  return authStore.isAuthenticated()
    ? true
    : router.createUrlTree(['/auth/login']);
};
```

Apply to `tabs.routes.ts`:

```typescript
{
  path: 'tabs',
  component: TabsPage,
  canActivate: [authGuard],
  children: [...]
}
```

---

## Supabase TypeScript Types

After all migrations are applied, regenerate types:

```bash
npx supabase gen types typescript \
  --project-id nvpkgrqfzrcwgigztymp \
  > src/app/shared/types/database.types.ts
```

This ensures `Tables<'tasks'>` includes the new `tag` column.

---

## Implementation Order

1. **Run Migration 001** — `updated_at` triggers  
2. **Run Migration 002** — auto-profile creation (CRITICAL — do before any real user signup)  
3. **Run Migration 003** — RLS policies  
4. **Run Migration 004** — `tasks.tag` column  
5. **Run Migration 005** — unique constraint on `habit_logs`  
6. **Run Migration 006** — streak trigger  
7. **Regenerate TypeScript types**  
8. **Build `AuthStore`** — expose `userId()` signal  
9. **Build `AuthStore.loadSession()`** — wire in `AppComponent`  
10. **Build `HabitsService`** — Supabase queries  
11. **Build `TasksService`** — Supabase queries  
12. **Build `ProfilesService`**  
13. **Update `HabitsStore`** — replace mock with real service calls  
14. **Update `TasksStore`** — replace mock with real service calls  
15. **Add auth guard** — protect `/tabs` routes  
16. **Wire `selectedDate`** — `TodayPage` passes date to stores on date change  
17. **Regenerate types again** if schema changed during development  

---

## What Stays Out of Scope (Future)

| Feature | Why deferred |
|---------|-------------|
| Google Calendar events table | Requires OAuth flow + token storage; settings flag gates it |
| `tasks` sub-tasks UI | `parent_id` is in DB but Today View doesn't render sub-tasks yet |
| Weekly habits filtering | `habit_frequency = 'weekly'` exists but Today View shows all active habits |
| Pomodoro session logging | `profiles.pomodoro_*` stores config, not session history |
| `total_score` gamification | Column exists but no scoring logic defined |
