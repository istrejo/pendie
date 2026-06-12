import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonRefresher, IonRefresherContent } from '@ionic/angular/standalone';
import { PopoverController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { calendarOutline, leafOutline, checkboxOutline, addOutline } from 'ionicons/icons';
import { AppHeaderComponent } from '../../shared/components/app-header/app-header.component';
import { DateSliderComponent } from './components/date-slider/date-slider.component';
import { CollapsibleSectionComponent } from '../../shared/components/collapsible-section/collapsible-section.component';
import { ScheduleSectionComponent } from './components/schedule-section/schedule-section.component';
import { HabitsSectionComponent } from './components/habits-section/habits-section.component';
import { TasksSectionComponent } from './components/tasks-section/tasks-section.component';
import { PomodoroTimerPillComponent } from '../../shared/components/pomodoro-timer-pill/pomodoro-timer-pill.component';
import { DatePickerModalComponent } from './components/date-picker-modal/date-picker-modal.component';
import { TodayEmptyStateComponent } from './components/today-empty-state/today-empty-state.component';
import { HabitsStore } from '../../store/habits.store';
import { TasksStore } from '../../store/tasks.store';

@Component({
  selector: 'app-today',
  templateUrl: 'today.page.html',
  styleUrls: ['today.page.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonContent,
    IonRefresher,
    IonRefresherContent,
    AppHeaderComponent,
    DateSliderComponent,
    CollapsibleSectionComponent,
    ScheduleSectionComponent,
    HabitsSectionComponent,
    TasksSectionComponent,
    PomodoroTimerPillComponent,
    TodayEmptyStateComponent,
  ],
})
export class TodayPage {
  selectedDate = signal(new Date());
  calendarIcon = signal('calendar-outline');
  addTaskIcon = signal('add-outline');

  taskSection = viewChild(TasksSectionComponent);

  private habitsStore = inject(HabitsStore);
  private tasksStore = inject(TasksStore);
  private popoverCtrl = inject(PopoverController);
  private router = inject(Router);

  isPastDate = computed(() => {
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);
    const selectedMidnight = new Date(this.selectedDate());
    selectedMidnight.setHours(0, 0, 0, 0);
    return selectedMidnight < todayMidnight;
  });

  isEmptyState = computed(
    () =>
      !this.tasksStore.isLoading() &&
      !this.habitsStore.isLoading() &&
      this.tasksStore.todayTasks().length === 0 &&
      this.habitsStore.todayHabits().length === 0
  );

  constructor() {
    addIcons({ calendarOutline, leafOutline, checkboxOutline, addOutline });

    effect(() => {
      const date = this.selectedDate();
      this.habitsStore.loadHabitsForDate(date);
      this.tasksStore.loadTasksForDate(date);
    });
  }

  async handleRefresh(event: CustomEvent): Promise<void> {
    const date = this.selectedDate();
    await Promise.all([
      this.habitsStore.loadHabitsForDate(date),
      this.tasksStore.loadTasksForDate(date),
    ]);
    (event.target as HTMLIonRefresherElement).complete();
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
