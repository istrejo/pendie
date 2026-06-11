# Phase 4 — Stats Page

> **Status:** 🔲 Pending
> **Depends on:** Phase 1 + Phase 2 complete
> **Route:** `tabs/stats`

---

## Route setup

Add to `tabs.routes.ts`:

```typescript
{
  path: 'stats',
  loadComponent: () => import('../../pages/stats/stats.page').then(m => m.StatsPage),
}
```

Add tab button in `tabs.page.html`:

```html
<ion-tab-button tab="stats">
  <ion-icon name="bar-chart-outline"></ion-icon>
  <ion-label>Stats</ion-label>
</ion-tab-button>
```

---

## Page structure

```
pages/stats/
  components/
    habit-streak-card/       # streak + completion rate per habit
    task-stats-card/         # task totals + rate by priority
    score-card/              # total score display
  stats.page.ts
  stats.page.html
  stats.page.scss
  stats.routes.ts
```

---

## `StatsPage` — `stats.page.ts`

```typescript
@Component({
  selector: 'app-stats',
  templateUrl: 'stats.page.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonContent, IonHeader, IonToolbar, IonTitle,
    IonRefresher, IonRefresherContent,
    HabitStreakCardComponent,
    TaskStatsCardComponent,
    ScoreCardComponent,
  ],
})
export class StatsPage implements OnInit {
  private statsService = inject(StatsService);

  habitStats = signal<HabitStats[]>([]);
  taskStats = signal<TaskStats | null>(null);
  profileStats = signal<ProfileStats | null>(null);
  isLoading = signal(true);
  error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.isLoading.set(true);
    try {
      const [habits, tasks, profile] = await Promise.all([
        this.statsService.getHabitStats(),
        this.statsService.getTaskStats(),
        this.statsService.getProfileStats(),
      ]);
      this.habitStats.set(habits);
      this.taskStats.set(tasks);
      this.profileStats.set(profile);
    } catch (e) {
      this.error.set(String(e));
    } finally {
      this.isLoading.set(false);
    }
  }

  async onRefresh(event: IonRefresherCustomEvent<RefresherEventDetail>): Promise<void> {
    await this.load();
    event.detail.complete();
  }
}
```

---

## Components

### `ScoreCardComponent`

Inputs: `score: InputSignal<number>`

Displays:
- Total score (large number)
- Label: "Total Score"
- Simple ion-card, no charts needed

### `HabitStreakCardComponent`

Inputs: `habits: InputSignal<HabitStats[]>`

Displays per habit:
- Title + color indicator
- Current streak (🔥 N days)
- Best streak (⭐ N days)
- Completion rate bar (7d and 30d as thin progress bars)

```html
@for (habit of habits(); track habit.habitId) {
  <div class="habit-row">
    <span class="habit-color" [style.background]="habit.color ?? 'var(--color-primary)'"></span>
    <span class="habit-title">{{ habit.title }}</span>
    <span class="streak current">🔥 {{ habit.currentStreak }}</span>
    <span class="streak best">⭐ {{ habit.bestStreak }}</span>
    <div class="rate-bar">
      <div class="rate-fill-7d" [style.width.%]="habit.completionRate7d * 100"></div>
    </div>
    <span class="rate-label">{{ (habit.completionRate7d * 100) | number:'1.0-0' }}% (7d)</span>
  </div>
}
```

### `TaskStatsCardComponent`

Inputs: `stats: InputSignal<TaskStats>`

Displays:
- Completed today / this week / this month (3 number chips)
- Completion rate by priority (3 small bars: high / medium / low)

---

## Data flow summary

```
StatsPage.ngOnInit()
  → StatsService.getHabitStats()    → habits[] + habit_logs (30d) merged in TS
  → StatsService.getTaskStats()     → 3 count queries in parallel
  → StatsService.getProfileStats()  → profiles.total_score
       ↓
  habitStats / taskStats / profileStats signals
       ↓
  HabitStreakCardComponent (input)
  TaskStatsCardComponent (input)
  ScoreCardComponent (input)
```

---

## Checklist

- [ ] Create `StatsPage` + route wired in tabs
- [ ] Create `ScoreCardComponent`
- [ ] Create `HabitStreakCardComponent`
- [ ] Create `TaskStatsCardComponent`
- [ ] Add `| number` pipe (Angular built-in, add to imports)
- [ ] Manual test: complete habits + tasks, check stats update on refresh
