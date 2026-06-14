import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { videocamOutline, locationOutline } from 'ionicons/icons';
import { ScheduleEvent } from '../../../../core/models/schedule-event.model';

@Component({
  selector: 'app-event-card',
  templateUrl: 'event-card.component.html',
  styleUrls: ['event-card.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon],
})
export class EventCardComponent {
  event = input.required<ScheduleEvent>();
  meetTapped = output<string>();

  borderColor = computed(() => {
    switch (this.event().colorRole) {
      case 'primary':
        return 'var(--ion-color-primary)';
      case 'secondary':
        return 'var(--ion-color-secondary)';
      case 'tertiary':
        return 'var(--color-tertiary)';
      case 'error':
        return 'var(--ion-color-danger)';
      default:
        return 'var(--ion-color-primary)';
    }
  });

  locationIcon = computed(() =>
    this.event().locationType === 'meet' ? 'videocam-outline' : 'location-outline'
  );

  constructor() {
    addIcons({ videocamOutline, locationOutline });
  }

  onCardClick(): void {
    const url = this.event().meetUrl;
    if (url) this.meetTapped.emit(url);
  }
}
