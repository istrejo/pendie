import { ScheduleEvent } from '../../../core/models/schedule-event.model';
import { HabitViewModel } from '../../../store/habits.store';
import { TaskViewModel } from '../../../store/tasks.store';
import { isSameDay, toLocalDateString, toMinutes } from '../../../shared/utils/time.util';

export const DEFAULT_TASK_MINUTES = 30;
const DEFAULT_HABIT_MINUTES = 15;
const MIN_GAP_MINUTES = 30;
const DAY_MINUTES = 1440;
/** Free time before this hour is sleep, not an opening to fill. */
const DAY_START = 7 * 60;

interface Span {
  /** Minutes since midnight. */
  start: number;
  end: number;
}

type BusyEntry =
  | (Span & { kind: 'task'; task: TaskViewModel })
  | (Span & { kind: 'habit'; habit: HabitViewModel })
  | (Span & { kind: 'event'; event: ScheduleEvent });

export type GapEntry = Span & { kind: 'gap'; suggestion: TaskViewModel | null };
export type TimelineEntry = BusyEntry | GapEntry | (Span & { kind: 'now' });

export interface TimelineInput {
  tasks: TaskViewModel[];
  habits: HabitViewModel[];
  events: ScheduleEvent[];
  date: Date;
  now: Date;
}

export interface DayPlan {
  entries: TimelineEntry[];
  allDay: ScheduleEvent[];
  untimedHabits: HabitViewModel[];
}

/** Merges everything with a time into one ordered day, with "now" and the free gaps worth filling. */
export function buildTimeline({ tasks, habits, events, date, now }: TimelineInput): DayPlan {
  const busy: BusyEntry[] = [];
  for (const task of tasks) {
    if (!task.scheduled_time) continue;
    const start = toMinutes(task.scheduled_time);
    busy.push({ kind: 'task', task, start, end: start + (task.duration_minutes ?? DEFAULT_TASK_MINUTES) });
  }
  for (const habit of habits) {
    if (!habit.scheduled_time) continue;
    const start = toMinutes(habit.scheduled_time);
    busy.push({ kind: 'habit', habit, start, end: start + DEFAULT_HABIT_MINUTES });
  }
  for (const event of events) {
    if (event.isAllDay) continue;
    const start = minutesWithin(date, new Date(event.start));
    const end = minutesWithin(date, new Date(event.end));
    if (start < DAY_MINUTES && end > 0) busy.push({ kind: 'event', event, start, end });
  }
  busy.sort((a, b) => a.start - b.start);

  const dateStr = toLocalDateString(date);
  return {
    entries: withNowAndGaps(busy, tasks, date, now),
    allDay: events.filter((e) => e.isAllDay && e.start.slice(0, 10) <= dateStr && dateStr < e.end.slice(0, 10)),
    untimedHabits: habits.filter((h) => !h.scheduled_time),
  };
}

function withNowAndGaps(busy: BusyEntry[], tasks: TaskViewModel[], date: Date, now: Date): TimelineEntry[] {
  if (!busy.length) return [];

  const isToday = isSameDay(date, now);
  const isPast = !isToday && date < now;
  if (isPast) return busy;

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const candidates = tasks.filter((t) => !t.is_completed && !t.scheduled_time);
  const entries: TimelineEntry[] = [];
  let freeFrom = isToday ? Math.max(nowMinutes, DAY_START) : Infinity;
  let nowPlaced = !isToday;

  for (const item of busy) {
    if (!nowPlaced && item.start > nowMinutes) {
      entries.push({ kind: 'now', start: nowMinutes, end: nowMinutes });
      nowPlaced = true;
    }

    const start = Math.ceil(freeFrom / 5) * 5;
    const length = item.start - start;
    if (length >= MIN_GAP_MINUTES) {
      const index = candidates.findIndex((t) => (t.duration_minutes ?? DEFAULT_TASK_MINUTES) <= length);
      const suggestion = index === -1 ? null : candidates.splice(index, 1)[0];
      entries.push({ kind: 'gap', start, end: item.start, suggestion });
    }

    entries.push(item);
    freeFrom = freeFrom === Infinity ? item.end : Math.max(freeFrom, item.end);
  }

  if (!nowPlaced) entries.push({ kind: 'now', start: nowMinutes, end: nowMinutes });
  return entries;
}

/** Minutes from midnight of `date`, clamped to that day. */
function minutesWithin(date: Date, moment: Date): number {
  if (isSameDay(date, moment)) return moment.getHours() * 60 + moment.getMinutes();
  return moment < date ? 0 : DAY_MINUTES;
}
