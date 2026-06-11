# Streaks & Stats — Implementation Plan

> **Branch:** `feat/streaks-stats`
> **Depends on:** Phase 2 backend complete (`feat/today-view`)

---

## What we're building

- Streak indicators on habit chips (current + best)
- Stats page with habit and task analytics
- Score/gamification wired to completions

## What we already have

| Thing | Status |
|-------|--------|
| `habits.current_streak` | ✅ DB column + auto-trigger |
| `habits.user_id`, `habit_logs.*` | ✅ Full history queryable |
| `tasks.is_completed + completed_at` | ✅ Ready |
| `profiles.total_score` | ✅ Column exists, logic missing |
| `habit_logs.completed_at` | ❌ Missing — added in Phase 1 |
| `habits.best_streak` | ❌ Missing — added in Phase 1 |

---

## Phases

| Phase | What | Effort |
|-------|------|--------|
| [01](./01-phase1-db.md) | DB — `best_streak`, `completed_at`, trigger update | Small |
| [02](./02-phase2-services.md) | StatsService + store queries | Medium |
| [03](./03-phase3-streak-ui.md) | Streak display in Today View | Small |
| [04](./04-phase4-stats-page.md) | Stats page UI | Medium |

---

## Stats we'll show

### Habits
- Current streak per habit (already in DB)
- Best streak per habit (Phase 1)
- Completion rate: last 7 days, last 30 days
- Total completions all-time

### Tasks
- Total completed today / this week / this month
- Completion rate by priority

### Profile
- Total score (wired to completions in Phase 2)
