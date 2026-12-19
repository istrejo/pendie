import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { optionsOutline, play } from 'ionicons/icons';
import { LocaleService } from '../../core/services/locale/locale.service';
import { AppHeaderComponent } from '../../shared/components/app-header/app-header.component';
import { toMinutes } from '../../shared/utils/time.util';
import { durationSeconds, nextSessionType, PomodoroStore, SessionType } from '../../store/pomodoro.store';
import { TasksStore, TaskViewModel } from '../../store/tasks.store';

/** Focus setup: pick a task and a length, see the route, start. The timer itself is FocusSessionPage. */
@Component({
  selector: 'app-pomodoro',
  templateUrl: 'pomodoro.page.html',
  styleUrls: ['pomodoro.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppHeaderComponent, IonContent, IonIcon, TranslatePipe],
})
export class PomodoroPage {
  protected readonly store = inject(PomodoroStore);
  protected readonly tasksStore = inject(TasksStore);
  protected readonly locale = inject(LocaleService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  private now = signal(new Date());
  private selectedId = signal<string | null>(null);

  tasks = computed(() => this.tasksStore.todayTasks().filter((t) => !t.is_completed));
  /** Null when nothing is chosen or the chosen task is gone or done. */
  selectedTask = computed(() => this.tasks().find((t) => t.id === this.selectedId()) ?? null);

  minutes = computed(() => this.store.settings().focusDuration);
  /** The usual lengths, plus the one set in settings when it is different. */
  lengths = computed(() => Array.from(new Set([15, 25, 50, this.minutes()])).sort((a, b) => a - b));

  preview = computed(() => {
    const settings = this.store.settings();
    const breakType = nextSessionType('focus', this.store.sessionsCompleted() + 1, settings);
    const types: SessionType[] = ['focus', breakType, 'focus'];
    let start = this.now().getHours() * 60 + this.now().getMinutes();
    return types.map((type) => {
      const minutes = durationSeconds(type, settings) / 60;
      const stop = { type, minutes, time: this.locale.time(start) };
      start += minutes;
      return stop;
    });
  });

  constructor() {
    addIcons({ optionsOutline, play });
    const clock = setInterval(() => this.now.set(new Date()), 30_000);
    inject(DestroyRef).onDestroy(() => clearInterval(clock));
  }

  ionViewWillEnter(): void {
    this.now.set(new Date());
    void this.tasksStore.loadTasksForDate(new Date());
  }

  protected taskDetail(task: TaskViewModel): string {
    return [
      task.scheduled_time ? this.locale.time(toMinutes(task.scheduled_time)) : '',
      task.priority === 'high' ? this.locale.text('today.high_priority') : '',
    ]
      .filter(Boolean)
      .join(', ');
  }

  select(id: string | null): void {
    this.selectedId.set(id);
  }

  setLength(focusDuration: number): void {
    if (focusDuration !== this.minutes()) this.store.updateSettings({ focusDuration });
  }

  start(): void {
    const task = this.selectedTask();
    this.store.setFocusTask(
      task && { id: task.id, title: task.title, subtaskIds: (task.subtasks ?? []).map((s) => s.id) },
    );
    this.store.startTimer();
    this.openSession();
  }

  openSession(): void {
    void this.router.navigate(['/focus']);
  }

  openSettings(): void {
    void this.router.navigate(['settings'], { relativeTo: this.route });
  }
}
