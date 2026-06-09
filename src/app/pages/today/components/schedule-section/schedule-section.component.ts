import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ScheduleEvent } from '../../../../core/models/schedule-event.model';
import { MOCK_SCHEDULE_EVENTS } from '../../data/mock-schedule.data';
import { EventCardComponent } from '../event-card/event-card.component';

@Component({
  selector: 'app-schedule-section',
  templateUrl: 'schedule-section.component.html',
  styleUrls: ['schedule-section.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EventCardComponent],
})
export class ScheduleSectionComponent {
  events = input<ScheduleEvent[]>(MOCK_SCHEDULE_EVENTS);
}
