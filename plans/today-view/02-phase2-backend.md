# Phase 2 — Backend & Real Data

> **Status:** 🔲 Pending
> **Supabase project:** `nvpkgrqfzrcwgigztymp` (Mastery Habits)

---

## Schema Audit

### Existing tables

| Table | Key columns |
|-------|-------------|
| `profiles` | `id` (FK→auth.users), `username`, `theme_preference`, `pomodoro_work_duration`, `pomodoro_short_break`, `pomodoro_long_break`, `total_score` |
| `habits` | `id`, `user_id`, `title`, `color`, `frequency (daily\|weekly)`, `is_active`, `current_streak` |
| `habit_logs` | `id`, `habit_id`, `user_id`, `completed_date` — the completion table |
| `tasks` | `id`, `user_id`, `title`, `description`, `priority (low\|medium\|high)`, `due_date`, `is_completed`, `completed_at`, `parent_id` |

### Gaps

| Gap | Impact |
|-----|--------|
| RLS enabled but **zero policies** | All queries blocked — inserts and selects fail silently |
| No `handle_new_user()` trigger | Signup creates auth user but no `profiles` row → FK fails on every insert |
| No `updated_at` auto-trigger | Column exists, never auto-set |
| No streak trigger on `habit_logs` | `current_streak` never updates automatically |
| `tasks.tag` column missing | Used in `TaskViewModel` — migration needed |
| No `UNIQUE(habit_id, completed_date)` on `habit_logs` | Duplicate completion logs possible |

---

## Database Migrations (run in order)

### 001 — `updated_at` auto-trigger

```sql
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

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

### 002 — Auto-create profile on signup ⚠️ CRITICAL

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

> Without this, every signup creates an auth user but no `profiles` row.
> All FK constraints (`habits.user_id`, `tasks.user_id`, `habit_logs.user_id` → `profiles.id`) will fail on every insert.

### 003 — RLS policies

```sql
-- profiles
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- habits
create policy "Users can view own habits"
  on public.habits for select using (auth.uid() = user_id);

create policy "Users can insert own habits"
  on public.habits for insert with check (auth.uid() = user_id);

create policy "Users can update own habits"
  on public.habits for update using (auth.uid() = user_id);

create policy "Users can delete own habits"
  on public.habits for delete using (auth.uid() = user_id);

-- habit_logs
create policy "Users can view own habit logs"
  on public.habit_logs for select using (auth.uid() = user_id);

create policy "Users can insert own habit logs"
  on public.habit_logs for insert with check (auth.uid() = user_id);

create policy "Users can delete own habit logs"
  on public.habit_logs for delete using (auth.uid() = user_id);

-- tasks
create policy "Users can view own tasks"
  on public.tasks for select using (auth.uid() = user_id);

create policy "Users can insert own tasks"
  on public.tasks for insert with check (auth.uid() = user_id);

create policy "Users can update own tasks"
  on public.tasks for update using (auth.uid() = user_id);

create policy "Users can delete own tasks"
  on public.tasks for delete using (auth.uid() = user_id);
```

### 004 — Add `tag` to tasks

```sql
alter table public.tasks
  add column tag text null;
```

### 005 — Unique constraint on `habit_logs`

```sql
alter table public.habit_logs
  add constraint habit_logs_habit_id_completed_date_key
  unique (habit_id, completed_date);
```

### 006 — Streak auto-update trigger

```sql
create or replace function public.update_habit_streak()
returns trigger language plpgsql security definer as $$
declare
  streak_count integer := 0;
  check_date date := current_date;
begin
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

## TypeScript Types Regeneration

After all migrations:

```bash
npx supabase gen types typescript \
  --project-id nvpkgrqfzrcwgigztymp \
  > src/app/shared/types/database.types.ts
```

---

## Angular Services

### `AuthStore` — `store/auth.store.ts`

```typescript
interface AuthState {
  session: Session | null;
  loading: boolean;
}

// Computed
userId: computed(() => store.session()?.user.id ?? null)
isAuthenticated: computed(() => store.session() !== null)

// Methods
loadSession(): Promise<void>   // call in AppComponent.ngOnInit
signOut(): Promise<void>
```

### `HabitsService` — `core/services/habits/habits.service.ts`

```typescript
// JOIN habits + habit_logs for date → returns completed: boolean per habit
getHabitsForDate(date: Date): Promise<HabitWithCompletion[]>

// If log exists → DELETE. If not → INSERT habit_log row.
toggleCompletion(habitId: string, date: Date): Promise<void>

createHabit(data: CreateHabitDto): Promise<Habit>
updateHabit(id: string, data: Partial<Habit>): Promise<Habit>
deactivateHabit(id: string): Promise<void>   // is_active = false
```

Query for `getHabitsForDate`:
```sql
SELECT habits.*, habit_logs.id as log_id
FROM habits
LEFT JOIN habit_logs
  ON habits.id = habit_logs.habit_id
  AND habit_logs.completed_date = :date
WHERE habits.is_active = true
ORDER BY habits.created_at ASC
```

### `TasksService` — `core/services/tasks/tasks.service.ts`

```typescript
// Tasks due on date + overdue incomplete tasks
getTasksForDate(date: Date): Promise<Task[]>

// Flips is_completed; sets/clears completed_at
toggleCompletion(taskId: string, currentState: boolean): Promise<void>

createTask(data: CreateTaskDto): Promise<Task>
updateTask(id: string, data: Partial<Task>): Promise<Task>
deleteTask(id: string): Promise<void>
```

Query for `getTasksForDate`:
```sql
SELECT * FROM tasks
WHERE (due_date::date = :date OR (due_date IS NULL AND is_completed = false))
ORDER BY is_completed ASC, priority DESC
```

### `ProfilesService` — `core/services/profiles/profiles.service.ts`

```typescript
getProfile(): Promise<Profile>
updateProfile(data: Partial<Profile>): Promise<Profile>
```

---

## Store Updates

### `HabitsStore`

Replace mock with real data:

```typescript
interface HabitsState {
  habits: HabitWithCompletion[];   // merged — no separate habitCompletions map
  selectedDate: Date;
  isLoading: boolean;
  error: string | null;
}

// Methods
loadHabitsForDate(date: Date): Promise<void>         // calls HabitsService
toggleHabitCompletion(habitId: string): Promise<void> // optimistic update + service
```

### `TasksStore`

Replace mock with real data:

```typescript
interface TasksState {
  tasks: Task[];
  selectedDate: Date;
  isLoading: boolean;
  error: string | null;
}

// Methods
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

Apply in `pages/tabs/tabs.routes.ts`:

```typescript
{
  path: 'tabs',
  component: TabsPage,
  canActivate: [authGuard],
  children: [...]
}
```

---

## `selectedDate` → Store Wiring

`TodayPage` owns `selectedDate = signal(new Date())`.
On date change → trigger both stores to reload.

```typescript
// today.page.ts
effect(() => {
  const date = this.selectedDate();
  this.habitsStore.loadHabitsForDate(date);
  this.tasksStore.loadTasksForDate(date);
});
```

---

## Implementation Order

| # | What | Depends on |
|---|------|-----------|
| 1 | Migration 001 — `updated_at` triggers | — |
| 2 | Migration 002 — `handle_new_user` | — |
| 3 | Migration 003 — RLS policies | — |
| 4 | Migration 004 — `tasks.tag` | — |
| 5 | Migration 005 — `habit_logs` unique | — |
| 6 | Migration 006 — streak trigger | 005 |
| 7 | Regenerate TypeScript types | All migrations |
| 8 | Build `AuthStore` | — |
| 9 | Wire `AuthStore.loadSession()` in `AppComponent` | 8 |
| 10 | Build `HabitsService` | 7 |
| 11 | Build `TasksService` | 7 |
| 12 | Build `ProfilesService` | 7 |
| 13 | Add `authGuard` → `tabs.routes.ts` | 8 |
| 14 | Update `HabitsStore` — replace mock, real service | 10, 8 |
| 15 | Update `TasksStore` — replace mock, real service | 11, 8 |
| 16 | Wire `selectedDate` effect in `TodayPage` | 14, 15 |
| 17 | Test: toggle habit, reload → state persists | All |
| 18 | Test: toggle task, reload → state persists | All |
