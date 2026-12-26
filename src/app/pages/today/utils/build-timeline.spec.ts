import { buildTimeline, findFreeSlots, TimelineInput } from './build-timeline';
import { TaskViewModel } from '../../../store/tasks.store';
import { HabitViewModel } from '../../../store/habits.store';
import { ScheduleEvent } from '../../../core/models/schedule-event.model';

const day = new Date(2026, 11, 17);
const at = (h: number, m = 0) => new Date(2026, 11, 17, h, m);

const task = (id: string, time: string | null, duration: number | null = null, done = false) =>
  ({ id, title: id, scheduled_time: time, duration_minutes: duration, is_completed: done }) as TaskViewModel;
const habit = (id: string, time: string | null) => ({ id, title: id, scheduled_time: time }) as HabitViewModel;
const event = (id: string, start: Date, end: Date) =>
  ({ id, title: id, start: start.toISOString(), end: end.toISOString(), isAllDay: false }) as ScheduleEvent;

function build(input: Partial<TimelineInput>) {
  return buildTimeline({ tasks: [], habits: [], events: [], date: day, now: at(6), ...input });
}
const shape = (plan: ReturnType<typeof build>) => plan.entries.map((e) => `${e.kind}@${e.start}`);

describe('buildTimeline', () => {
  it('merges tasks, habits and events by start time', () => {
    const plan = build({
      now: new Date(2026, 11, 18, 9),
      tasks: [task('t', '11:20:00')],
      habits: [habit('h', '07:30:00')],
      events: [event('e', at(10), at(10, 45))],
    });
    expect(shape(plan)).toEqual(['habit@450', 'event@600', 'task@680']);
  });

  it('keeps items without a time apart', () => {
    const plan = build({ tasks: [task('a', null), task('b', '09:00')], habits: [habit('c', null)] });
    expect(plan.untimedHabits.map((h) => h.id)).toEqual(['c']);
    expect(plan.entries.some((e) => e.kind === 'task' && e.task.id === 'a')).toBeFalse();
  });

  it('offers the free time left from now, rounded up to five minutes', () => {
    const plan = build({ now: at(11, 22), tasks: [task('a', '09:00', 60), task('b', '14:00')] });
    expect(shape(plan)).toEqual(['task@540', 'now@682', 'gap@685', 'task@840']);
  });

  it('ignores gaps shorter than 30 minutes', () => {
    const plan = build({ tasks: [task('a', '09:00', 60), task('b', '10:25')] });
    expect(plan.entries.filter((e) => e.kind === 'gap' && e.start >= 600)).toEqual([]);
  });

  it('does not report free time hidden by a longer overlapping item', () => {
    const plan = build({
      now: at(9),
      events: [event('long', at(9), at(12))],
      tasks: [task('a', '09:30', 15), task('b', '12:00')],
    });
    expect(plan.entries.some((e) => e.kind === 'gap')).toBeFalse();
  });

  it('suggests a pending task that fits, once', () => {
    const plan = build({
      now: at(9),
      tasks: [
        task('a', '09:00', 30), task('b', '10:30', 30), task('c', '12:00', 30),
        task('done', null, 15, true), task('too long', null, 120), task('fits', null, 45),
      ],
    });
    const gaps = plan.entries.filter((e) => e.kind === 'gap');
    expect(gaps.map((g) => g.suggestion?.id ?? null)).toEqual(['fits', null]);
  });

  it('shows no gaps and no "now" on a past day', () => {
    const plan = build({ now: new Date(2026, 11, 20, 12), tasks: [task('a', '09:00'), task('b', '15:00')] });
    expect(shape(plan)).toEqual(['task@540', 'task@900']);
  });

  it('shows gaps but no "now" on a future day', () => {
    const plan = build({ now: new Date(2026, 11, 10, 12), tasks: [task('a', '09:00', 60), task('b', '15:00')] });
    expect(shape(plan)).toEqual(['task@540', 'gap@600', 'task@900']);
  });

  it('cuts events at midnight and drops those of other days', () => {
    const plan = build({
      now: new Date(2026, 11, 20),
      events: [
        event('overnight', new Date(2026, 11, 16, 22), at(1)),
        event('other', new Date(2026, 11, 16, 9), new Date(2026, 11, 16, 10)),
      ],
    });
    expect(plan.entries.map((e) => [e.start, e.end])).toEqual([[0, 60]]);
  });

  it('lists all-day events of that day only (the end date is exclusive)', () => {
    const allDay = (id: string, start: string, end: string) => ({ id, start, end, isAllDay: true }) as ScheduleEvent;
    const plan = build({
      events: [allDay('today', '2026-12-17', '2026-12-18'), allDay('yesterday', '2026-12-16', '2026-12-17')],
    });
    expect(plan.allDay.map((e) => e.id)).toEqual(['today']);
    expect(plan.entries.some((e) => e.kind === 'event')).toBeFalse();
  });

  it('keeps the line on a day without times: "now" and the rest of the day free', () => {
    const plan = build({ now: at(11, 22), tasks: [task('fits', null, 45)] });
    expect(shape(plan)).toEqual(['now@682', 'gap@685']);
    const gap = plan.entries[1];
    expect(gap.end).toBe(22 * 60);
    expect(gap.kind === 'gap' && gap.suggestion?.id).toBe('fits');
  });

  it('starts the free day at 7:00 when it is earlier or another day', () => {
    expect(shape(build({ now: at(5) }))).toEqual(['now@300', 'gap@420']);
    expect(shape(build({ now: new Date(2026, 11, 10, 12) }))).toEqual(['gap@420']);
  });

  it('shows only "now" once a day without times is over, and nothing on a past one', () => {
    expect(shape(build({ now: at(21, 50) }))).toEqual(['now@1310']);
    expect(shape(build({ now: new Date(2026, 11, 20, 12) }))).toEqual([]);
  });
});

describe('findFreeSlots', () => {
  const slots = (input: Partial<TimelineInput>, minutes: number) =>
    findFreeSlots({ tasks: [], habits: [], events: [], date: day, now: at(6), ...input }, minutes);

  it('offers the openings where the length fits, up to the end of the day', () => {
    const found = slots({ now: at(9, 2), tasks: [task('a', '10:00', 60), task('b', '13:00', 30)] }, 60);
    expect(found).toEqual([
      { start: 660, free: 120 },
      { start: 810, free: 510 },
    ]);
  });

  it('offers at most three openings', () => {
    const tasks = ['09:00', '11:00', '13:00', '15:00'].map((t) => task(t, t, 30));
    expect(slots({ tasks }, 30).length).toBe(3);
  });

  it('offers nothing on a past day or once the day is over', () => {
    expect(slots({ now: new Date(2026, 11, 20) }, 30)).toEqual([]);
    expect(slots({ now: at(21, 50) }, 30)).toEqual([]);
  });
});
