import { ScheduleEvent } from '../../../core/models/schedule-event.model';

export const MOCK_SCHEDULE_EVENTS: ScheduleEvent[] = [
  {
    id: '1',
    title: 'Design Sync',
    time: '10:00 AM',
    locationType: 'meet',
    locationDetail: 'Google Meet',
    colorRole: 'primary',
  },
  {
    id: '2',
    title: 'Lunch w/ Sarah',
    time: '12:30 PM',
    locationType: 'location',
    locationDetail: 'Blue Bottle Cafe',
    colorRole: 'tertiary',
  },
];
