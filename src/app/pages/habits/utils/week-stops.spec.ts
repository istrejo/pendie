import { HabitWeek } from '../../../core/services/habits/habits.service';
import { buildWeekStops, summarizeWeek } from './week-stops';

// Thursday; the week runs from Monday 14 to Sunday 20
const today = new Date(2026, 11, 17, 12);
const habit = (over: Partial<HabitWeek>): HabitWeek =>
  ({ id: 'h', recurrence_days: 127, created_at: '2026-01-01T00:00:00Z', completedDates: [], ...over }) as HabitWeek;

describe('buildWeekStops', () => {
  it('marks done, missed, today and upcoming days', () => {
    const stops = buildWeekStops(habit({ completedDates: ['2026-12-14', '2026-12-16'] }), today);
    expect(stops).toEqual(['done', 'missed', 'done', 'today', 'upcoming', 'upcoming', 'upcoming']);
  });

  it('turns off days the habit is not scheduled for', () => {
    // Monday, Wednesday and Friday
    const stops = buildWeekStops(habit({ recurrence_days: 2 + 8 + 32 }), today);
    expect(stops).toEqual(['missed', 'off', 'missed', 'off', 'upcoming', 'off', 'off']);
  });

  it('turns off days before the habit existed', () => {
    const stops = buildWeekStops(habit({ created_at: new Date(2026, 11, 16, 9).toISOString() }), today);
    expect(stops.slice(0, 3)).toEqual(['off', 'off', 'missed']);
  });

  it('still shows a completion logged on an unscheduled day', () => {
    const stops = buildWeekStops(habit({ recurrence_days: 2, completedDates: ['2026-12-15'] }), today);
    expect(stops[1]).toBe('done');
  });
});

describe('summarizeWeek', () => {
  it('counts every stop that is not off', () => {
    const daily = habit({ completedDates: ['2026-12-14'] });
    const mondays = habit({ recurrence_days: 2, completedDates: ['2026-12-14'] });
    expect(summarizeWeek([daily, mondays], today)).toEqual({ done: 2, total: 8 });
  });
});
