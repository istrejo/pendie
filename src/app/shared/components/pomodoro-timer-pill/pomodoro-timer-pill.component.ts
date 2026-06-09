import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { timerOutline } from 'ionicons/icons';

@Component({
  selector: 'app-pomodoro-timer-pill',
  templateUrl: 'pomodoro-timer-pill.component.html',
  styleUrls: ['pomodoro-timer-pill.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon],
})
export class PomodoroTimerPillComponent {
  constructor() {
    addIcons({ timerOutline });
  }
}
