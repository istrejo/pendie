# Phase 2 — StatsService & Store

> **Status:** 🔲 Pending
> **Depends on:** Phase 1 complete

---

## `StatsService` — `core/services/stats/stats.service.ts`

Single service. All queries are read-only. No store needed — stats page uses signals locally.

```typescript
export interface HabitStats {
  habitId: string;
  title: string;
  color: string | null;
  currentStreak: number;
  bestStreak: number;
  completionRate7d: number;   // 0–1
  completionRate30d: number;  // 0–1
  totalCompletions: number;
}

export interface TaskStats {
  completedToday: number;
  completedThisWeek: number;
  completedThisMonth: number;
  totalCompleted: number;
  completionRateByPriority: {
    high: number;
    medium: number;
    low: number;
  };
}

export interface ProfileStats {
  totalScore: number;
  totalHabitCompletions: number;
  totalTaskCompletions: number;
}
```

### Methods

```typescript
// Single query: habits LEFT JOIN habit_logs (last 30 days)
// Computes both 7d and 30d rates in one pass
getHabitStats(): Promise<HabitStats[]>

// Two queries: tasks for week range + tasks for month range
getTaskStats(): Promise<TaskStats>

// Single query: profiles WHERE id = userId
getProfileStats(): Promise<ProfileStats>
```

### `getHabitStats` query strategy

```
1. Fetch all active habits (current_streak, best_streak, title, color)
2. Fetch habit_logs for last 30 days (habit_id, completed_date)
3. Merge in TypeScript:
   - totalCompletions = count of logs per habit_id
   - completionRate7d = logs in last 7d / 7
   - completionRate30d = logs in last 30d / 30
```

No heavy SQL — same two-query pattern as `HabitsService.getHabitsForDate`.

### `getTaskStats` query strategy

```sql
-- completedToday
SELECT count(*) FROM tasks
WHERE is_completed = true
  AND completed_at::date = current_date;

-- completedThisWeek
SELECT count(*) FROM tasks
WHERE is_completed = true
  AND completed_at >= date_trunc('week', now());

-- completedThisMonth
SELECT count(*) FROM tasks
WHERE is_completed = true
  AND completed_at >= date_trunc('month', now());

-- completionRateByPriority
SELECT priority, count(*) as total,
  count(*) filter (where is_completed = true) as completed
FROM tasks
GROUP BY priority;
```

In supabase-js: 3 parallel `.select('count')` calls + 1 grouped select.

---

## Store: no `StatsStore`

Stats page owns its own state with plain signals:

```typescript
// stats.page.ts
habitStats = signal<HabitStats[]>([]);
taskStats = signal<TaskStats | null>(null);
profileStats = signal<ProfileStats | null>(null);
isLoading = signal(true);
```

`StatsService` injected directly in page. Load on `ngOnInit`. Refresh on pull-to-refresh.

Reason: stats are read-only, not shared across multiple pages. No need for a global store.

---

## Update `HabitsStore`

`HabitWithCompletion` needs `best_streak` (comes from DB after Phase 1):

```typescript
// No change needed — Tables<'habits'> will include best_streak after type regen
// HabitWithCompletion extends Tables<'habits'> already
```

---

## Update `AuthStore` — expose `totalScore`

After Phase 1 score triggers are live, expose score in `ProfilesService` result.
Wire `total_score` display in app header via `ProfilesService.getProfile()` or add to `AuthStore`.

Option A (simpler): Stats page fetches `getProfileStats()` on load.
Option B (global): Add `profileStats` to a new `ProfileStore`.

→ **Go with Option A** for now. Stats page is the only consumer.

---

## Checklist

- [ ] Create `StatsService` with `getHabitStats`, `getTaskStats`, `getProfileStats`
- [ ] Verify `HabitWithCompletion` includes `best_streak` after type regen
- [ ] No `StatsStore` — page-level signals only
