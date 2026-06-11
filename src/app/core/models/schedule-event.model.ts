export type EventColorRole = 'primary' | 'tertiary' | 'secondary' | 'error';
export type EventLocationType = 'meet' | 'location';

export interface ScheduleEvent {
  id: string;
  title: string;
  time: string;
  locationType: EventLocationType;
  locationDetail: string;
  colorRole: EventColorRole;
}
