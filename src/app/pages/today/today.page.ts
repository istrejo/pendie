import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonRefresher, IonRefresherContent } from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { PopoverController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, optionsOutline, todayOutline } from 'ionicons/icons';
import { AppHeaderComponent, HeaderAction } from '../../shared/components/app-header/app-header.component';
import { WeekStripComponent } from './components/week-strip/week-strip.component';
import { DayTimelineComponent } from './components/day-timeline/day-timeline.component';
import { HabitsSectionComponent } from './components/habits-section/habits-section.component';
import { TasksSectionComponent } from './components/tasks-section/tasks-section.component';
import { DatePickerModalComponent } from './components/date-picker-modal/date-picker-modal.component';
import { TodayEmptyStateComponent } from './components/today-empty-state/today-empty-state.component';
import { HabitsStore } from '../../store/habits.store';
import { TasksStore } from '../../store/tasks.store';
import { CalendarStore } from '../../store/calendar.store';
import { CalendarService } from '../../core/services/calendar/calendar.service';
import { LocaleService } from '../../core/services/locale/locale.service';
import { isSameDay, startOfWeek, toTimeString } from '../../shared/utils/time.util';
import { TasksSectionService } from './components/tasks-section/services/tasks-section.service';
import { buildTimeline, GapEntry } from './utils/build-timeline';

@Component({
  selector: 'app-today',
  templateUrl: 'today.page.html',
  styleUrls: ['today.page.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.wide-time]': 'locale.uses12Hours()' },
  providers: [TasksSectionService],
  imports: [
    IonButton,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    AppHeaderComponent,
    WeekStripComponent,
    DayTimelineComponent,
    HabitsSectionComponent,
    TasksSectionComponent,
    TodayEmptyStateComponent,
    TranslatePipe,
  ],
})
export class TodayPage {
  selectedDate = signal(new Date());

  private now = signal(new Date());

  private habitsStore = inject(HabitsStore);
  private tasksStore = inject(TasksStore);
  private calendarStore = inject(CalendarStore);
  private popoverCtrl = inject(PopoverController);
  private router = inject(Router);
  private calendarService = inject(CalendarService);
  protected readonly taskActions = inject(TasksSectionService);
  protected readonly locale = inject(LocaleService);
  private hasEntered = false;

  isPastDate = computed(() => !isSameDay(this.selectedDate(), this.now()) && this.selectedDate() < this.now());
  /** The week strip already reaches today when it shows the current week. */
  showBackToToday = computed(() => !isSameDay(startOfWeek(this.selectedDate()), startOfWeek(this.now())));

  headerActions = computed<HeaderAction[]>(() => {
    const actions: HeaderAction[] = [];
    if (this.showBackToToday()) {
      actions.push({ id: 'today', icon: 'today-outline', label: this.locale.text('today.back_to_today') });
    }
    if (!this.isPastDate()) {
      actions.push({ id: 'add', icon: 'add-outline', label: this.locale.text('today.add_task') });
    }
    return [...actions, { id: 'settings', icon: 'options-outline', label: this.locale.text('settings.title') }];
  });

  plan = computed(() =>
    buildTimeline({
      tasks: this.tasksStore.todayTasks(),
      habits: this.habitsStore.todayHabits(),
      events: this.calendarStore.events(),
      date: this.selectedDate(),
      now: this.now(),
    })
  );

  isFirstLoad = computed(
    () =>
      (this.tasksStore.isLoading() && !this.tasksStore.todayTasks().length) ||
      (this.habitsStore.isLoading() && !this.habitsStore.todayHabits().length)
  );

  hasUntimed = computed(
    () => this.plan().untimedHabits.length > 0 || this.tasksStore.todayTasks().some((t) => !t.scheduled_time)
  );

  hasLoadError = computed(() => !!this.tasksStore.error() || !!this.habitsStore.error());

  /** After a failed load an untouched line would present the day as free, so it needs real content. */
  showTimeline = computed(
    () =>
      !this.isFirstLoad() &&
      (!this.hasLoadError() ||
        this.plan().allDay.length > 0 ||
        this.plan().entries.some((e) => e.kind !== 'now' && e.kind !== 'gap'))
  );

  isEmptyState = computed(
    () =>
      !this.hasLoadError() &&
      !this.tasksStore.isLoading() &&
      !this.habitsStore.isLoading() &&
      !this.calendarStore.isLoading() &&
      this.tasksStore.todayTasks().length === 0 &&
      this.habitsStore.todayHabits().length === 0 &&
      this.calendarStore.events().length === 0
  );

  constructor() {
    addIcons({ addOutline, optionsOutline, todayOutline });
    const clock = setInterval(() => this.now.set(new Date()), 30_000);
    inject(DestroyRef).onDestroy(() => clearInterval(clock));

    this.calendarStore.checkStatus();
    this.handleCalendarReturn();

    effect(() => {
      const date = this.selectedDate();
      // The stores read their own state while loading; that must not retrigger this effect
      untracked(() => {
        void this.habitsStore.loadHabitsForDate(date);
        void this.tasksStore.loadTasksForDate(date);
      });
    });

    effect(() => {
      const date = this.selectedDate();
      // Wait for the connection status check so disconnected users skip the fetch
      if (!this.calendarStore.statusChecked()) return;
      untracked(() => void this.calendarStore.loadEventsForDate(date));
    });
  }

  /** Other tabs share these stores and may have loaded another day, so refresh on return. */
  ionViewWillEnter(): void {
    this.now.set(new Date());
    if (this.hasEntered) {
      this.retry();
      if (this.calendarStore.statusChecked()) void this.calendarStore.loadEventsForDate(this.selectedDate());
    }
    this.hasEntered = true;
  }

  async handleRefresh(event: CustomEvent): Promise<void> {
    const date = this.selectedDate();
    await Promise.all([
      this.habitsStore.loadHabitsForDate(date),
      this.tasksStore.loadTasksForDate(date),
      this.calendarStore.loadEventsForDate(date),
    ]);
    (event.target as HTMLIonRefresherElement).complete();
  }

  onHeaderAction(id: string): void {
    if (id === 'add') void this.taskActions.openSheet();
    else if (id === 'today') this.resetToToday();
    else void this.router.navigate(['/tabs/settings']);
  }

  onGapSelected(gap: GapEntry): void {
    void this.taskActions.openSheet({ task: gap.suggestion ?? undefined, time: toTimeString(gap.start) });
  }

  onHabitToggled(id: string): void {
    void this.habitsStore.toggleHabitCompletion(id);
  }

  openMeet(url: string): void {
    this.calendarService.openMeetUrl(url);
  }

  retry(): void {
    const date = this.selectedDate();
    this.habitsStore.loadHabitsForDate(date);
    this.tasksStore.loadTasksForDate(date);
  }

  private handleCalendarReturn(): void {
    const params = new URLSearchParams(window.location.search);
    const calendarParam = params.get('calendar');
    if (!calendarParam) return;

    if (calendarParam === 'connected') {
      void this.calendarStore.markConnected();
    } else if (calendarParam === 'error') {
      this.calendarStore.setError(params.get('reason') ?? 'calendar_connection_failed');
    }
    void this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }

  async openDatePicker(event: MouseEvent): Promise<void> {
    const popover = await this.popoverCtrl.create({
      component: DatePickerModalComponent,
      componentProps: { initialDate: this.selectedDate().toISOString() },
      cssClass: 'date-picker-popover',
      event,
      dismissOnSelect: false,
    });
    await popover.present();
    const { data, role } = await popover.onWillDismiss<Date>();
    if (role === 'confirm' && data) {
      this.selectedDate.set(data);
    }
  }

  goToHabits(): void {
    this.router.navigate(['/tabs/habits']);
  }

  resetToToday(): void {
    this.selectedDate.set(new Date());
  }
}
