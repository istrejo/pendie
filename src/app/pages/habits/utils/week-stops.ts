import { HabitWeek } from '../../../core/services/habits/habits.service';
import { DAY_BIT_BY_WEEKDAY_INDEX, isDaySelected } from '../../../shared/utils/recurrence-days.util';
import { addDays, startOfWeek, toLocalDateString } from '../../../shared/utils/time.util';

/** `off`: not scheduled that day, or the habit did not exist yet. */
export type WeekStop = 'done' | 'missed' | 'today' | 'upcoming' | 'off';

/** Monday to Sunday of the week that contains `today`. */
export function buildWeekStops(habit: HabitWeek, today: Date): WeekStop[] {
  const monday = startOfWeek(today);
  const todayStr = toLocalDateString(today);
  const createdStr = toLocalDateString(new Date(habit.created_at));

  return Array.from({ length: 7 }, (_, i): WeekStop => {
    const day = addDays(monday, i);
    const dayStr = toLocalDateString(day);
    if (habit.completedDates.includes(dayStr)) return 'done';
    if (dayStr < createdStr || !isDaySelected(habit.recurrence_days, DAY_BIT_BY_WEEKDAY_INDEX[day.getDay()])) {
      return 'off';
    }
    if (dayStr === todayStr) return 'today';
    return dayStr < todayStr ? 'missed' : 'upcoming';
  });
}

export function summarizeWeek(habits: HabitWeek[], today: Date): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const habit of habits) {
    const stops = buildWeekStops(habit, today).filter((stop) => stop !== 'off');
    total += stops.length;
    done += stops.filter((stop) => stop === 'done').length;
  }
  return { done, total };
}
