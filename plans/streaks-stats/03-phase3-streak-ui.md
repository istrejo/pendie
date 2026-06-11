# Phase 3 — Streak Display in Today View

> **Status:** 🔲 Pending
> **Depends on:** Phase 1 + Phase 2 complete
> **Stitch screens:** Today View habit chip area

---

## What changes

`HabitChipComponent` already receives `HabitWithCompletion` as input.
After Phase 1, `Tables<'habits'>` includes `best_streak` and `current_streak`.
No store changes needed — data already flows through `HabitsStore.todayHabits`.

---

## `HabitChipComponent` updates

### New inputs (no new inputs needed — data already in `habit` input)

```typescript
// Already available via habit()
habit().current_streak  // number
habit().best_streak     // number
```

### Template update

Show streak badge when `current_streak > 0`:

```html
<!-- streak badge -->
@if (habit().current_streak > 0) {
  <span class="streak-badge">
    🔥 {{ habit().current_streak }}
  </span>
}
```

Or using ion-badge:

```html
@if (habit().current_streak > 0) {
  <ion-badge color="warning">{{ habit().current_streak }}</ion-badge>
}
```

### Computed for display logic

```typescript
// habit-chip.component.ts
streakLabel = computed(() => {
  const s = this.habit().current_streak;
  if (s === 0) return null;
  return s;
});

isBestStreak = computed(() =>
  this.habit().current_streak > 0 &&
  this.habit().current_streak === this.habit().best_streak
);
```

`isBestStreak` → visual indicator (gold border, different color) when on personal best.

---

## `HabitsSectionComponent` — no changes needed

Already passes `HabitViewModel` to chips. Data flows through.

---

## Checklist

- [ ] Update `habit-chip.component.html` — streak badge
- [ ] Update `habit-chip.component.ts` — `streakLabel` + `isBestStreak` computed
- [ ] Update `habit-chip.component.scss` — streak badge styles
- [ ] Manual test: complete habit, reload, verify streak badge appears
