import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IonIcon, IonButton } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { addCircleOutline, leafOutline, calendarOutline, timeOutline } from 'ionicons/icons';

@Component({
  selector: 'app-today-empty-state',
  templateUrl: 'today-empty-state.component.html',
  styleUrls: ['today-empty-state.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon, IonButton],
})
export class TodayEmptyStateComponent {
  isPast = input<boolean>(false);

  addTask = output<void>();
  browseHabits = output<void>();
  backToToday = output<void>();

  constructor() {
    addIcons({ addCircleOutline, leafOutline, calendarOutline, timeOutline });
  }
}
