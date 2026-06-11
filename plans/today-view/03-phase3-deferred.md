# Phase 3 — Deferred Features

> **Status:** 🔲 Future — no timeline set

These were explicitly excluded from Phase 1 and Phase 2 to keep scope tight. Each item below is independent and can be picked up separately.

---

## Google Calendar Integration

**What:** Real calendar events in the Schedule section instead of mock data.

**Approach:**
- Settings screen toggle: "Connect Google Calendar"
- OAuth flow via Supabase or a separate Google OAuth provider
- Store access/refresh tokens in a new `calendar_integrations` table
- Fetch events via Google Calendar API on `TodayPage` load for the selected date
- `ScheduleSectionComponent` already accepts `events: ScheduleEvent[]` input — just swap mock for real data

**DB needed:**
```sql
create table public.calendar_integrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id),
  provider text not null default 'google',
  access_token text not null,
  refresh_token text,
  expires_at timestamptz,
  created_at timestamptz default now()
);
```

**Blocked by:** Settings screen (needs toggle UI) + Google OAuth setup.

---

## Add Task Flow

**What:** "Add task" button in `TasksSectionComponent` opens a modal/sheet to create a new task.

**Approach:**
- Bottom sheet (Ionic `IonModal` with `initialBreakpoint`) with a mini form
- Fields: title (required), priority (optional, default medium), due_date (optional, defaults to selected date), tag (optional)
- On submit → `tasksStore.createTask(data)` → optimistic insert → Supabase

**Blocked by:** Phase 2 `TasksService.createTask` must exist first.

---

## Pomodoro Timer Pill — Live Timer

**What:** Pill shows real countdown from `PomodoroStore` instead of static `25:00`.

**Approach:**
- Create `PomodoroStore` with `withState({ remaining: 25 * 60, running: false, mode: 'work' })`
- `PomodoroTimerPillComponent` reads `pomodoroStore.remaining()` and formats as `MM:SS`
- Tap on pill navigates to `/tabs/pomodoro`
- `PomodoroPage` owns start/pause/reset controls

**DB:** No DB needed — timer state is ephemeral (lives in memory per session). User settings (`pomodoro_work_duration`, etc.) already in `profiles`.

---

## Header Buttons

**Calendar icon (left):**
- Opens a full month calendar picker (Ionic modal)
- Selecting a date updates `TodayPage.selectedDate`
- Could use a date picker library or custom component

**Account icon (right):**
- Navigates to a Profile screen (`/tabs/settings/profile`)
- Shows avatar, username, total_score, edit form

---

## Sub-tasks

**What:** `tasks.parent_id` already exists in DB. Today View could show sub-tasks nested under their parent.

**Approach:**
- `TaskCardComponent` receives `subtasks: Task[]` input
- Render sub-tasks as an indented list inside the card
- `TasksService.getTasksForDate` groups by `parent_id`

---

## Weekly Habits

**What:** `habits.frequency = 'weekly'` exists but Today View shows all active habits regardless.

**Approach:**
- `HabitsService.getHabitsForDate` filters: daily habits show every day; weekly habits show on their designated day of the week
- Requires a `scheduled_days` column or convention (e.g. weekly habits show on Mondays)

---

## Gamification — `total_score`

**What:** `profiles.total_score` column exists. No scoring logic defined yet.

**Approach (proposed):**
- +10 points per habit completed
- +5 points per task completed
- DB trigger on `habit_logs` INSERT and `tasks` UPDATE (is_completed = true) to increment score
- Show score in header or profile screen
