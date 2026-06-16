export interface DayConfig {
  label: string;
  bit: number;
}

export const ALL_DAYS = 127;
export const WEEKDAYS = 62;

export const DAY_CONFIG: DayConfig[] = [
  { label: 'Mon', bit: 2 },
  { label: 'Tue', bit: 4 },
  { label: 'Wed', bit: 8 },
  { label: 'Thu', bit: 16 },
  { label: 'Fri', bit: 32 },
  { label: 'Sat', bit: 64 },
  { label: 'Sun', bit: 1 },
];

/** Index = `Date.getDay()` (0=Sun..6=Sat). */
export const DAY_BIT_BY_WEEKDAY_INDEX = [1, 2, 4, 8, 16, 32, 64];

export function toggleDay(current: number | null, bit: number): number {
  return (current ?? ALL_DAYS) ^ bit;
}

export function isDaySelected(current: number | null | undefined, bit: number): boolean {
  return ((current ?? 0) & bit) !== 0;
}

export function getRecurrenceLabel(recurrenceDays: number | null | undefined): 'Daily' | 'Weekly' | 'Custom' {
  const days = recurrenceDays ?? ALL_DAYS;
  const bitCount = days.toString(2).split('1').length - 1;
  if (bitCount === 7) return 'Daily';
  if (bitCount === 1) return 'Weekly';
  return 'Custom';
}
