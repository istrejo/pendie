# Today View — Implementation Plan

> **Stitch reference:** Project `2673083030812216083`
> - Light: screen `8bdc46bc45f347a380656baf820a3413`
> - Dark: screen `508cdbadaa6e4046b6d6a3c7d3d238dd`

---

## Layout Overview

Five content zones + two persistent chrome elements:

| Zone | Description |
|------|-------------|
| Header | App bar — calendar icon / "Pendie" / account icon |
| Date Slider | 7-day horizontal scroll, active day highlighted |
| Schedule | Collapsible — mocked Google Calendar events |
| Habits | Collapsible — horizontal chips, toggle done |
| Tasks | Collapsible — vertical list, toggle done |
| Pomodoro Pill | Floating button above tab bar (shared) |
| Tab Bar | Updated styles + active-pill indicator + animations |

---

## Component Tree

```
TodayPage
├── <app-date-slider>                        today/components/date-slider/
├── <app-collapsible-section>                shared/components/collapsible-section/
│   └── <app-schedule-section>               today/components/schedule-section/
│       └── <app-event-card> (×n)            today/components/event-card/
├── <app-collapsible-section>
│   └── <app-habits-section>                 today/components/habits-section/
│       └── <app-habit-chip> (×n)            today/components/habit-chip/
├── <app-collapsible-section>
│   └── <app-tasks-section>                  today/components/tasks-section/
│       └── <app-task-card> (×n)             today/components/task-card/
└── <app-pomodoro-timer-pill>                shared/components/pomodoro-timer-pill/

TabsPage (updated)
└── <ion-tab-bar> with active-pill styling
```

---

## Files

### New — shared components

| File | Purpose |
|------|---------|
| `shared/components/collapsible-section/collapsible-section.component.ts` | Generic expand/collapse wrapper — header slot + content ng-content |
| `shared/components/collapsible-section/collapsible-section.component.html` | |
| `shared/components/collapsible-section/collapsible-section.component.scss` | max-height + opacity transition |
| `shared/components/pomodoro-timer-pill/pomodoro-timer-pill.component.ts` | Fixed pill button — static 25:00 for now |
| `shared/components/pomodoro-timer-pill/pomodoro-timer-pill.component.html` | |
| `shared/components/pomodoro-timer-pill/pomodoro-timer-pill.component.scss` | |

### New — models & data

| File | Purpose |
|------|---------|
| `core/models/schedule-event.model.ts` | `ScheduleEvent` interface |
| `core/models/habit.model.ts` | `Habit` interface (if not already typed from DB types) |
| `core/models/task.model.ts` | `Task` interface (if not already typed from DB types) |

### New — today page components

All in `pages/today/components/`:

| Component | Inputs | Outputs | Notes |
|-----------|--------|---------|-------|
| `date-slider` | — | `dateChange: Date` | `model<Date>()` two-way; generates ±3 days around today |
| `schedule-section` | `events: ScheduleEvent[]` | — | Reads mock data; no real Google Cal yet |
| `event-card` | `event: ScheduleEvent` | — | Left color border via `colorRole` |
| `habits-section` | — | — | Reads `HabitsStore` |
| `habit-chip` | `habit: Habit` | `toggled` | Completed vs pending visual state |
| `tasks-section` | — | — | Reads `TasksStore`; "Add task" stub |
| `task-card` | `task: Task` | `toggled` | Priority badge, tag, strikethrough when done |

Each component = `.ts` + `.html` + `.scss` (3 files per component).

### Modified

| File | What changes |
|------|-------------|
| `pages/today/today.page.ts` | Wire all child components; inject stores |
| `pages/today/today.page.html` | Full layout per Stitch design |
| `pages/today/today.page.scss` | New — page-level styles |
| `pages/tabs/tabs.page.ts` | Update icons (filled + outline sets); import new tab styles |
| `pages/tabs/tabs.page.html` | Keep `ion-tab-bar`; rely on CSS for active-pill |
| `pages/tabs/tabs.page.scss` | Active-pill override + transition |
| `store/habits.store.ts` | Add mock habits + `toggleHabitCompletion(id)` |
| `store/tasks.store.ts` | Add mock tasks + `toggleTaskCompletion(id)` |
| `theme/variables.scss` | Add missing tokens: `--color-secondary-container`, `--color-on-secondary-container`, `--color-tertiary-fixed-dim` |

---

## Implementation Steps

### Step 1 — Missing design tokens

Add to `theme/variables.scss` (`:root` and `.dark` blocks):

```scss
// :root
--color-secondary-container: #6cf8bb;
--color-on-secondary-container: #00714d;
--color-tertiary-fixed-dim: #ffb95f;
--color-inverse-on-surface: #eaf1ff;

// .dark
--color-secondary-container: #005e82;
--color-on-secondary-container: #c4e7ff;
--color-tertiary-fixed-dim: #bdc2ff;
--color-inverse-on-surface: #171f33;
```

### Step 2 — Models

**`schedule-event.model.ts`**
```typescript
export type EventColorRole = 'primary' | 'tertiary' | 'secondary' | 'error';
export type EventLocationType = 'meet' | 'location';

export interface ScheduleEvent {
  id: string;
  title: string;
  time: string;          // display string e.g. "10:00 AM"
  locationType: EventLocationType;
  locationDetail: string;
  colorRole: EventColorRole;
}
```

### Step 3 — Stores: mock data + actions

**`habits.store.ts`** — add:
- `mockHabits` array (3-4 habits, mix of completed/pending)
- `withState({ habits: mockHabits[], loading: false })`
- `toggleHabitCompletion(id: string)` — flips `completed` on matching habit
- Computed: `todayHabits` (all for now — real filtering by schedule comes later)

**`tasks.store.ts`** — add:
- `mockTasks` array (3-4 tasks: mix of priorities, one completed)
- `toggleTaskCompletion(id: string)` — flips `completed`
- Computed: `todayTasks` — tasks due today (mock: all tasks)

### Step 4 — CollapsibleSectionComponent

**Inputs:**
- `title = input.required<string>()`
- `icon = input.required<string>()`
- `iconColor = input<string>('primary')`
- `initiallyOpen = input<boolean>(true)`

**Internal:**
- `isOpen = signal(this.initiallyOpen())` — toggle on header click
- Chevron: `rotate(180deg)` when closed, `rotate(0deg)` when open

**Animation:**
```scss
.collapsible-content {
  overflow: hidden;
  transition: max-height 300ms ease-in-out, opacity 300ms ease-in-out;
  
  &.closed {
    max-height: 0;
    opacity: 0;
  }
}
```

Use `@if` to conditionally apply class, or bind `[style.max-height]` dynamically.

**Content projection:**
```html
<ng-content select="[slot=content]"></ng-content>
```

### Step 5 — DateSliderComponent

- Generates array of 7 `Date` objects: `[-3, -2, -1, 0, +1, +2, +3]` from today
- `selectedDate = model<Date>()` — two-way binding
- Today auto-selected on init (`ngOnInit` or `afterViewInit`)
- Active day: `--ion-color-primary` bg, white text, `scale(1.05)` transform
- Scroll to active day on init (center it)
- `@for (day of days(); track day.getTime())` — OnPush safe

```html
<div class="date-slider">
  @for (day of days(); track day.toDateString()) {
    <button
      class="day-chip"
      [class.active]="isActive(day)"
      (click)="selectDate(day)">
      <span class="day-label">{{ day | date:'EEE' | uppercase }}</span>
      <span class="day-number">{{ day | date:'d' }}</span>
    </button>
  }
</div>
```

### Step 6 — EventCardComponent

- `event = input.required<ScheduleEvent>()`
- Left border color mapped from `colorRole` to CSS var: `var(--ion-color-primary)`, `var(--color-tertiary)`, etc.
- Icon: `videocam` (meet) or `location_on` (location) — use Ionicons equivalents: `videocam-outline` / `location-outline`

### Step 7 — ScheduleSectionComponent

- `events = input<ScheduleEvent[]>(MOCK_SCHEDULE_EVENTS)`
- Renders inside CollapsibleSection with `icon="event"` and `iconColor="primary"`
- `@if (events().length === 0)` → empty state text
- Mock data in `pages/today/data/mock-schedule.data.ts` (constant, not a service)

**MOCK data:**
```typescript
export const MOCK_SCHEDULE_EVENTS: ScheduleEvent[] = [
  { id: '1', title: 'Design Sync', time: '10:00 AM', locationType: 'meet', locationDetail: 'Google Meet', colorRole: 'primary' },
  { id: '2', title: 'Lunch w/ Sarah', time: '12:30 PM', locationType: 'location', locationDetail: 'Blue Bottle Cafe', colorRole: 'tertiary' },
];
```

> **Google Calendar integration:** Gated by a settings flag (future work). `ScheduleSectionComponent` will accept real events when the service is ready. No stub service needed now — just the mock constant.

### Step 8 — HabitChipComponent

- `habit = input.required<Habit>()`
- Output: `toggled = output<string>()` — emits `habit.id`
- Completed state: `--color-secondary-container` bg + `--color-on-secondary-container` text + `checkmark-circle` (filled)
- Pending state: `--color-surface` bg + `--color-outline-variant` border + `ellipse-outline` icon
- Transition on toggle: subtle scale pulse (150ms)

### Step 9 — HabitsSectionComponent

- `habits = habitsStore.todayHabits` — from injected `HabitsStore`
- Renders `HabitChipComponent` in horizontal scroll, no-scrollbar
- On chip toggle: `habitsStore.toggleHabitCompletion(id)`

### Step 10 — TaskCardComponent

- `task = input.required<Task>()`
- Output: `toggled = output<string>()` — emits `task.id`
- Completed: `opacity: 0.6`, title `text-decoration: line-through`
- Priority badge: `--color-error-container` bg + `--color-on-error-container` text (only for high priority)
- Tag: label-md, `--color-on-surface-variant`
- Toggle icon: `ellipse-outline` → `checkmark-circle` when done

### Step 11 — TasksSectionComponent

- `tasks = tasksStore.todayTasks` — from injected `TasksStore`
- Renders `TaskCardComponent` list
- "Add task" button at bottom (stub — no nav yet)
- On card toggle: `tasksStore.toggleTaskCompletion(id)`

### Step 12 — PomodoroTimerPillComponent (shared)

- Fixed position: `bottom: calc(var(--ion-safe-area-bottom, 0px) + 56px + 16px)`, `right: 16px`
- Styles: `--color-inverse-surface` bg, `--color-inverse-on-surface` text
- Static display: `25:00` (PomodoroStore integration = Phase 2)
- Click → router navigate to `/tabs/pomodoro`
- Timer icon: `time-outline` or Ionicons `timer-outline`

### Step 13 — TodayPage assembly

**No `IonHeader`** — custom `<header>` element matches Stitch exactly.

```html
<!-- today.page.html -->
<header class="today-header">
  <button class="icon-btn" (click)="openCalendar()">
    <ion-icon name="calendar-today-outline"></ion-icon>
  </button>
  <h1 class="app-title">Pendie</h1>
  <button class="icon-btn" (click)="openProfile()">
    <ion-icon name="person-circle-outline"></ion-icon>
  </button>
</header>

<ion-content [fullscreen]="true">
  <app-date-slider [(selectedDate)]="selectedDate" />
  
  <app-collapsible-section title="Schedule" icon="calendar-outline" iconColor="primary">
    <app-schedule-section slot="content" />
  </app-collapsible-section>

  <app-collapsible-section title="Habits" icon="leaf-outline" iconColor="secondary">
    <app-habits-section slot="content" />
  </app-collapsible-section>

  <app-collapsible-section title="Tasks" icon="checkbox-outline" iconColor="primary">
    <app-tasks-section slot="content" />
  </app-collapsible-section>
</ion-content>

<app-pomodoro-timer-pill />
```

> **Note on IonContent:** Keep `ion-content` for Ionic's scroll handling + safe area padding. The header is custom (not IonHeader) so set `--offset-top` or use `padding-top` on ion-content.

### Step 14 — Tab Bar: styles + animations

**Design (from Stitch):**
- Active tab: pill-shaped `--color-secondary-container` background, `--color-on-secondary-container` text, filled icon
- Inactive tab: no background, `--color-on-surface-variant` text, outline icon

**Ionic CSS overrides in `tabs.page.scss`:**
```scss
ion-tab-bar {
  --background: var(--color-surface-container-low);
  --border: none;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.05);
  border-radius: 16px 16px 0 0;
}

ion-tab-button {
  --color: var(--color-on-surface-variant);
  --color-selected: var(--color-on-secondary-container);
  border-radius: 999px;
  transition: background 200ms ease-in-out, transform 150ms ease-in-out;

  &.tab-selected {
    background: var(--color-secondary-container);
    transform: scale(0.95);
  }

  &:active {
    transform: scale(0.9);
  }
}
```

**Icon swap (filled vs outline):**
- Register both variants in `addIcons()` — e.g. `today` + `todayOutline`
- In template: `[name]="isActive('today') ? 'today' : 'today-outline'"`
- But `ion-tab-button` auto-adds `.tab-selected` — bind icon name conditionally using a getter or computed

**Updated icons (Ionicons equivalents for Stitch Material Symbols):**
| Tab | Stitch icon | Ionicons active | Ionicons inactive |
|-----|-------------|-----------------|-------------------|
| Today | `today` | `calendar` | `calendar-outline` |
| Habits | `cached` | `repeat` | `repeat-outline` |
| Pomodoro | `timer` | `timer` | `timer-outline` |
| Settings | `settings` | `settings` | `settings-outline` |

---

## Design Token Mapping

| Stitch class | CSS var to use |
|---|---|
| `bg-background` | `var(--ion-background-color)` |
| `text-on-surface` | `var(--color-on-surface)` |
| `text-on-surface-variant` | `var(--color-on-surface-variant)` |
| `bg-surface` | `var(--color-surface)` |
| `bg-surface-container-low` | `var(--color-surface-container-low)` |
| `border-outline-variant` | `var(--color-outline-variant)` |
| `text-primary` / `bg-primary` | `var(--ion-color-primary)` |
| `text-secondary` / `bg-secondary` | `var(--ion-color-secondary)` |
| `bg-secondary-container` | `var(--color-secondary-container)` ← **add to variables.scss** |
| `text-on-secondary-container` | `var(--color-on-secondary-container)` ← **add to variables.scss** |
| `bg-inverse-surface` | `var(--color-inverse-surface)` |
| `text-inverse-on-surface` | `var(--color-inverse-on-surface)` ← **add to variables.scss** |
| `bg-error-container` | `var(--color-error-container)` |
| `text-on-error-container` | `var(--color-on-error-container)` |
| `text-tertiary` | `var(--color-tertiary)` |

---

## Angular Conventions Checklist

All components must follow project rules:

- [ ] `standalone: true`
- [ ] `ChangeDetectionStrategy.OnPush`
- [ ] `inject()` for DI — no constructor injection
- [ ] `input()`, `output()`, `model()` — no `@Input()` / `@Output()`
- [ ] `@if`, `@for` — no `*ngIf`, `*ngFor`
- [ ] No `async` pipe — use `toSignal()` if converting Observables
- [ ] File naming: `kebab-case.component.ts`

---

## What's Out of Scope (Phase 2)

- Real Google Calendar API integration (use mock data + settings flag stub)
- Add Task flow (button renders, no navigation)
- Real Supabase data for habits/tasks (stores use mock data now)
- Pomodoro timer logic (pill shows static `25:00`)
- User profile screen (account button renders, no action)
- Calendar date picker modal (calendar button renders, no action)

---

## Estimated File Count

| Category | Files |
|----------|-------|
| New shared components | 6 (2 components × 3 files) |
| New today components | 21 (7 components × 3 files) |
| New models | 1–3 |
| New mock data | 1 |
| Modified | 8 |
| **Total** | **~39 files** |
