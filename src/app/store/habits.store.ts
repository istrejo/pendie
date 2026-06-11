import { inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { computed } from '@angular/core';
import { HabitsService, HabitWithCompletion } from '../core/services/habits/habits.service';

export type HabitViewModel = HabitWithCompletion;

interface HabitsState {
  habits: HabitWithCompletion[];
  selectedDate: Date;
  isLoading: boolean;
  error: string | null;
}

const initialState: HabitsState = {
  habits: [],
  selectedDate: new Date(),
  isLoading: false,
  error: null,
};

export const HabitsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    todayHabits: computed<HabitViewModel[]>(() => store.habits()),
  })),
  withMethods((store, habitsService = inject(HabitsService)) => ({
    async loadHabitsForDate(date: Date): Promise<void> {
      patchState(store, { isLoading: true, error: null, selectedDate: date });
      try {
        const habits = await habitsService.getHabitsForDate(date);
        patchState(store, { habits, isLoading: false });
      } catch (e) {
        patchState(store, { error: String(e), isLoading: false });
      }
    },

    async toggleHabitCompletion(habitId: string): Promise<void> {
      const current = store.habits().find((h) => h.id === habitId);
      if (!current) return;

      patchState(store, {
        habits: store.habits().map((h) =>
          h.id === habitId ? { ...h, completed: !h.completed } : h
        ),
      });

      try {
        await habitsService.toggleCompletion(habitId, store.selectedDate());
      } catch {
        patchState(store, {
          habits: store.habits().map((h) =>
            h.id === habitId ? { ...h, completed: current.completed } : h
          ),
        });
      }
    },
  }))
);
