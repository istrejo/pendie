import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IonButton, IonIcon, IonSpinner } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { logoGoogle } from 'ionicons/icons';
import { CalendarStore } from '../../../../store/calendar.store';
import { EventCardComponent } from '../event-card/event-card.component';

@Component({
  selector: 'app-schedule-section',
  templateUrl: 'schedule-section.component.html',
  styleUrls: ['schedule-section.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonButton, IonIcon, IonSpinner, EventCardComponent],
})
export class ScheduleSectionComponent {
  calendarStore = inject(CalendarStore);

  constructor() {
    addIcons({ logoGoogle });
  }

  connect(): void {
    void this.calendarStore.connect();
  }

  disconnect(): void {
    void this.calendarStore.disconnect();
  }
}
