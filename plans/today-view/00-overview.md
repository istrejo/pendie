# Today View — Overview

> **Stitch:** Project `2673083030812216083`
> — Light `8bdc46bc45f347a380656baf820a3413` / Dark `508cdbadaa6e4046b6d6a3c7d3d238dd`
>
> **Supabase:** Project `nvpkgrqfzrcwgigztymp` (Mastery Habits)

## Phases

| File | Phase | Status |
|------|-------|--------|
| `01-phase1-frontend.md` | UI components + mock data | ✅ Done (PR #2) |
| `02-phase2-backend.md` | DB migrations + services + real data | 🔲 Pending |
| `03-phase3-deferred.md` | Google Cal, Add Task, Pomodoro logic | 🔲 Future |

---

## Layout

| Zone | Description |
|------|-------------|
| Header | App bar — calendar icon / "Pendie" / account icon |
| Date Slider | 7-day horizontal scroll, active day highlighted |
| Schedule | Collapsible — mocked Google Calendar events |
| Habits | Collapsible — horizontal chips, toggle done |
| Tasks | Collapsible — vertical list, toggle done |
| Pomodoro Pill | Floating button above tab bar |
| Tab Bar | Active-pill indicator + transitions |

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

## Design Token Mapping

| Stitch class | CSS var |
|---|---|
| `bg-background` | `var(--ion-background-color)` |
| `text-on-surface` | `var(--color-on-surface)` |
| `text-on-surface-variant` | `var(--color-on-surface-variant)` |
| `bg-surface` | `var(--color-surface)` |
| `bg-surface-container-low` | `var(--color-surface-container-low)` |
| `border-outline-variant` | `var(--color-outline-variant)` |
| `text-primary` / `bg-primary` | `var(--ion-color-primary)` |
| `text-secondary` / `bg-secondary` | `var(--ion-color-secondary)` |
| `bg-secondary-container` | `var(--color-secondary-container)` |
| `text-on-secondary-container` | `var(--color-on-secondary-container)` |
| `bg-inverse-surface` | `var(--color-inverse-surface)` |
| `text-inverse-on-surface` | `var(--color-inverse-on-surface)` |
| `bg-error-container` | `var(--color-error-container)` |
| `text-on-error-container` | `var(--color-on-error-container)` |
| `text-tertiary` | `var(--color-tertiary)` |

---

## Angular Conventions (non-negotiable)

- `standalone: true` on every component
- `ChangeDetectionStrategy.OnPush` on every component
- `inject()` for DI — no constructor injection
- `input()`, `output()`, `model()` — no `@Input()` / `@Output()`
- `@if`, `@for` — no `*ngIf`, `*ngFor`
- No `async` pipe — use `toSignal()` if converting Observables
- File naming: `kebab-case.component.ts`
- No barrel files unless folder has 4+ exports
