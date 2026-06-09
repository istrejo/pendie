import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { computed } from '@angular/core';
import { Tables } from '../shared/types/database.types';

type Habit = Tables<'habits'>;

export interface HabitViewModel extends Habit {
  completed: boolean;
}

interface HabitsState {
  habits: Habit[];
  habitCompletions: Record<string, boolean>;
  isLoading: boolean;
  error: string | null;
}

const mockHabits: Habit[] = [
  {
    id: '1',
    title: 'Drink Water',
    color: null,
    current_streak: 3,
    frequency: 'daily',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    user_id: 'mock',
  },
  {
    id: '2',
    title: 'Read 20 pages',
    color: null,
    current_streak: 0,
    frequency: 'daily',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    user_id: 'mock',
  },
  {
    id: '3',
    title: 'Stretch',
    color: null,
    current_streak: 1,
    frequency: 'daily',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    user_id: 'mock',
  },
];

const initialState: HabitsState = {
  habits: mockHabits,
  habitCompletions: { '1': true, '2': false, '3': false },
  isLoading: false,
  error: null,
};

export const HabitsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    todayHabits: computed<HabitViewModel[]>(() =>
      store.habits().map((habit) => ({
        ...habit,
        completed: store.habitCompletions()[habit.id] ?? false,
      }))
    ),
  })),
  withMethods((store) => ({
    toggleHabitCompletion(id: string): void {
      const current = store.habitCompletions();
      patchState(store, { habitCompletions: { ...current, [id]: !current[id] } });
    },
  }))
);
