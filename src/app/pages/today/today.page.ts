import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonRefresher, IonRefresherContent } from '@ionic/angular/standalone';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { PopoverController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { calendarOutline, leafOutline, checkboxOutline, addOutline, optionsOutline } from 'ionicons/icons';
import { AppHeaderComponent, HeaderAction } from '../../shared/components/app-header/app-header.component';
import { DateSliderComponent } from './components/date-slider/date-slider.component';
import { CollapsibleSectionComponent } from '../../shared/components/collapsible-section/collapsible-section.component';
import { HabitsSectionComponent } from './components/habits-section/habits-section.component';
import { TasksSectionComponent } from './components/tasks-section/tasks-section.component';
import { DatePickerModalComponent } from './components/date-picker-modal/date-picker-modal.component';
import { TodayEmptyStateComponent } from './components/today-empty-state/today-empty-state.component';
import { HabitsStore } from '../../store/habits.store';
import { TasksStore } from '../../store/tasks.store';
import { CalendarStore } from '../../store/calendar.store';

@Component({
  selector: 'app-today',
  templateUrl: 'today.page.html',
  styleUrls: ['today.page.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonButton,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    AppHeaderComponent,
    DateSliderComponent,
    CollapsibleSectionComponent,
    HabitsSectionComponent,
    TasksSectionComponent,
    TodayEmptyStateComponent,
    TranslatePipe,
  ],
})
export class TodayPage {
  selectedDate = signal(new Date());

  taskSection = viewChild(TasksSectionComponent);

  private habitsStore = inject(HabitsStore);
  private tasksStore = inject(TasksStore);
  private calendarStore = inject(CalendarStore);
  private popoverCtrl = inject(PopoverController);
  private router = inject(Router);
  private translate = inject(TranslateService);

  isPastDate = computed(() => {
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);
    const selectedMidnight = new Date(this.selectedDate());
    selectedMidnight.setHours(0, 0, 0, 0);
    return selectedMidnight < todayMidnight;
  });

  headerActions = computed<HeaderAction[]>(() => {
    const settings = { id: 'settings', icon: 'options-outline', label: this.translate.instant('settings.title') };
    if (this.isPastDate()) return [settings];
    return [{ id: 'add', icon: 'add-outline', label: this.translate.instant('today.add_task') }, settings];
  });

  hasLoadError = computed(() => !!this.tasksStore.error() || !!this.habitsStore.error());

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
    addIcons({ calendarOutline, leafOutline, checkboxOutline, addOutline, optionsOutline });

    this.calendarStore.checkStatus();
    this.handleCalendarReturn();

    effect(() => {
      const date = this.selectedDate();
      this.habitsStore.loadHabitsForDate(date);
      this.tasksStore.loadTasksForDate(date);
      // Wait for the connection status check so disconnected users skip the fetch
      if (this.calendarStore.statusChecked()) {
        this.calendarStore.loadEventsForDate(date);
      }
    });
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
    if (id === 'add') void this.taskSection()?.openSheet();
    else void this.router.navigate(['/tabs/settings']);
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
