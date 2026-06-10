import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  calendarOutline,
  personCircleOutline,
  leafOutline,
  checkboxOutline,
} from 'ionicons/icons';
import { AppHeaderComponent } from '../../shared/components/app-header/app-header.component';
import { DateSliderComponent } from './components/date-slider/date-slider.component';
import { CollapsibleSectionComponent } from '../../shared/components/collapsible-section/collapsible-section.component';
import { ScheduleSectionComponent } from './components/schedule-section/schedule-section.component';
import { HabitsSectionComponent } from './components/habits-section/habits-section.component';
import { TasksSectionComponent } from './components/tasks-section/tasks-section.component';
import { PomodoroTimerPillComponent } from '../../shared/components/pomodoro-timer-pill/pomodoro-timer-pill.component';

@Component({
  selector: 'app-today',
  templateUrl: 'today.page.html',
  styleUrls: ['today.page.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonContent,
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
  personIcon = signal('person-circle-outline');

  constructor() {
    addIcons({
      calendarOutline,
      personCircleOutline,
      leafOutline,
      checkboxOutline,
    });
  }
}
