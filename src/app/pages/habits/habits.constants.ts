export const HABIT_CATEGORIES = [
  { key: 'health',      name: 'Health',   icon: 'barbell-outline' },
  { key: 'work',        name: 'Work',     icon: 'briefcase-outline' },
  { key: 'study',       name: 'Study',    icon: 'book-outline' },
  { key: 'finance',     name: 'Finance',  icon: 'cash-outline' },
  { key: 'mindfulness', name: 'Mindful',  icon: 'leaf-outline' },
] as const;

export type CategoryKey = typeof HABIT_CATEGORIES[number]['key'];
export const DEFAULT_HABIT_ICON = 'repeat-outline';

export function getCategoryIcon(colorKey: string | null): string {
  const cat = HABIT_CATEGORIES.find(c => c.key === colorKey);
  return cat?.icon ?? DEFAULT_HABIT_ICON;
}

export function getFrequencyLabel(frequency: string): string {
  return frequency === 'daily' ? 'Daily' : 'Weekly';
}
