import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { arrowForwardOutline, checkmarkOutline, chevronDownOutline, pause, play, playSkipForwardOutline } from 'ionicons/icons';
import { LocaleService } from '../../../core/services/locale/locale.service';
import { HabitsStore } from '../../../store/habits.store';
import { PomodoroStore } from '../../../store/pomodoro.store';
import { TasksStore } from '../../../store/tasks.store';

const HABITS_PER_BREAK = 3;

/** Full-screen timer. The same screen turns into the break, so the cycle never changes route. */
@Component({
  selector: 'app-focus-session',
  templateUrl: 'focus-session.page.html',
  styleUrls: ['focus-session.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent, IonIcon, TranslatePipe],
})
export class FocusSessionPage {
  protected readonly store = inject(PomodoroStore);
  private habitsStore = inject(HabitsStore);
  private tasksStore = inject(TasksStore);
  private locale = inject(LocaleService);
  private router = inject(Router);

  isBreak = computed(() => this.store.sessionType() !== 'focus');
  elapsedPercent = computed(() => (1 - this.store.progress()) * 100);

  endTime = computed(() => {
    const endAt = this.store.endAt();
    if (endAt === null) return null;
    const end = new Date(endAt);
    return this.locale.time(end.getHours() * 60 + end.getMinutes());
  });

  /** Waiting to start, as opposed to paused halfway. */
  isFresh = computed(() => this.store.timeRemaining() === this.store.totalTime());

  private habitIds = signal<string[]>([]);
  /** Fixed when the break starts, so a habit stays visible after marking it. */
  habits = computed(() => {
    const all = this.habitsStore.todayHabits();
    return this.habitIds()
      .map((id) => all.find((h) => h.id === id))
      .filter((h) => h !== undefined);
  });

  constructor() {
    addIcons({ arrowForwardOutline, checkmarkOutline, chevronDownOutline, pause, play, playSkipForwardOutline });
    effect(() => {
      if (this.isBreak()) untracked(() => void this.pickHabits());
    });
  }

  toggleTimer(): void {
    if (this.store.isRunning()) this.store.pauseTimer();
    else this.store.startTimer();
  }

  backToWork(): void {
    this.store.skipSession();
    this.store.startTimer();
  }

  /** Leaves the screen; the timer keeps going and the Focus tab offers the way back. */
  minimize(): void {
    void this.router.navigate(['/tabs/pomodoro']);
  }

  finish(): void {
    const focus = this.store.focusTask();
    const task = focus && this.tasksStore.todayTasks().find((t) => t.id === focus.id);
    if (task && !task.is_completed) {
      void this.tasksStore.toggleTaskCompletion(task.id);
      if (task.subtasks?.length) void this.tasksStore.setAllSubtasksCompletion(task.id, true);
    }
    this.store.endSession();
    this.minimize();
  }

  toggleHabit(id: string): void {
    void this.habitsStore.toggleHabitCompletion(id);
  }

  private async pickHabits(): Promise<void> {
    await this.habitsStore.loadHabitsForDate(new Date());
    this.habitIds.set(
      this.habitsStore
        .todayHabits()
        .filter((h) => !h.completed)
        .slice(0, HABITS_PER_BREAK)
        .map((h) => h.id),
    );
  }
}
