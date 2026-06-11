# Phase 1 — Frontend (UI Components)

> **Status:** ✅ Done — merged in PR #2 (`feat/today-view`)

---

## Files Created (~39 total)

### New — shared components

| File | Purpose |
|------|---------|
| `shared/components/collapsible-section/` (×3) | Generic expand/collapse wrapper — header + ng-content + CSS animation |
| `shared/components/pomodoro-timer-pill/` (×3) | Fixed floating pill above tab bar — static 25:00 |

### New — models & data

| File | Purpose |
|------|---------|
| `core/models/schedule-event.model.ts` | `ScheduleEvent` interface + `EventColorRole` + `EventLocationType` |
| `pages/today/data/mock-schedule.data.ts` | `MOCK_SCHEDULE_EVENTS` constant (2 events) |

### New — today page components

All in `pages/today/components/`:

| Component | Inputs | Outputs | Notes |
|-----------|--------|---------|-------|
| `date-slider` | — | — | `model<Date>()` two-way; ±3 days around today |
| `schedule-section` | `events: ScheduleEvent[]` | — | Defaults to `MOCK_SCHEDULE_EVENTS` |
| `event-card` | `event: ScheduleEvent` | — | Left border color from `colorRole` |
| `habits-section` | — | — | Reads `HabitsStore.todayHabits` |
| `habit-chip` | `habit: HabitViewModel` | `toggled` | Done/pending visual state |
| `tasks-section` | — | — | Reads `TasksStore.todayTasks`; "Add task" stub |
| `task-card` | `task: TaskViewModel` | `toggled` | Priority badge, tag, strikethrough |

Each component = `.ts` + `.html` + `.scss`.

### Modified

| File | What changed |
|------|-------------|
| `pages/today/today.page.ts/html/scss` | Full rewrite — custom header, all sections, pomodoro pill |
| `pages/tabs/tabs.page.scss` | Active-pill indicator + transition animation |
| `store/habits.store.ts` | Mock data + `HabitViewModel` + `toggleHabitCompletion` |
| `store/tasks.store.ts` | Mock data + `TaskViewModel` + `toggleTaskCompletion` |
| `theme/variables.scss` | Added 4 missing tokens (secondary-container, inverse-on-surface, etc.) |

---

## Implementation Notes (discoveries during build)

- **NgRx `signalStore` signals are read-only** — use `patchState(store, {...})`, not `.set()` directly.
- **`habits.completed` doesn't exist in DB** — used `habitCompletions: Record<string, boolean>` state slice merged into `HabitViewModel` via computed.
- **`tasks.tag` doesn't exist in DB** — added `TaskViewModel extends Task` with `tag: string | null`. Migration pending (Phase 2).
- **`leaf-outline` / `checkbox-outline` icons** — registered in `today.page.ts` because `CollapsibleSectionComponent` can't know the icon strings the parent passes as inputs.
- **`CollapsibleSection.isOpen`** — initialized to `true` hardcoded; `initiallyOpen` input exists but `signal(this.initiallyOpen())` isn't safe before Angular initializes inputs.

---

## What's Still Mock / Stub in This Phase

| Thing | Current state | Fixed in |
|-------|---------------|----------|
| Habits data | In-memory mock array | Phase 2 |
| Tasks data | In-memory mock array | Phase 2 |
| Habit toggle | Flips local state only | Phase 2 |
| Task toggle | Flips local state only | Phase 2 |
| Pomodoro pill | Shows static `25:00`, no tap action | Phase 3 |
| Date slider | Changes `selectedDate` but stores don't react | Phase 2 |
| Auth guard | No guard on `/tabs` routes | Phase 2 |
| Header buttons | Calendar + account icons render, no action | Phase 3 |
| "Add task" btn | Renders, no navigation | Phase 3 |
