import { ChangeDetectionStrategy, Component, effect, inject, signal, viewChild } from '@angular/core';
import { IonContent, IonRefresher, IonRefresherContent } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { calendarOutline, leafOutline, checkboxOutline, addOutline } from 'ionicons/icons';
import { AppHeaderComponent } from '../../shared/components/app-header/app-header.component';
import { DateSliderComponent } from './components/date-slider/date-slider.component';
import { CollapsibleSectionComponent } from '../../shared/components/collapsible-section/collapsible-section.component';
import { ScheduleSectionComponent } from './components/schedule-section/schedule-section.component';
import { HabitsSectionComponent } from './components/habits-section/habits-section.component';
import { TasksSectionComponent } from './components/tasks-section/tasks-section.component';
import { PomodoroTimerPillComponent } from '../../shared/components/pomodoro-timer-pill/pomodoro-timer-pill.component';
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
  ],
})
export class TodayPage {
  selectedDate = signal(new Date());
  calendarIcon = signal('calendar-outline');
  addTaskIcon = signal('add-outline');

  taskSection = viewChild(TasksSectionComponent);

  private habitsStore = inject(HabitsStore);
  private tasksStore = inject(TasksStore);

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
}
