import { inject, computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { HabitsService, HabitWithCompletion, CreateHabitDto, WeekDay } from '../core/services/habits/habits.service';

export type HabitViewModel = HabitWithCompletion;

interface HabitsState {
  habits: HabitWithCompletion[];
  selectedDate: Date;
  weeklyProgress: WeekDay[];
  isLoading: boolean;
  error: string | null;
}

const initialState: HabitsState = {
  habits: [],
  selectedDate: new Date(),
  weeklyProgress: [],
  isLoading: false,
  error: null,
};

export const HabitsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    todayHabits: computed<HabitViewModel[]>(() => store.habits()),
    weeklyAvg: computed<number>(() => {
      const progress = store.weeklyProgress();
      if (!progress.length) return 0;
      const filled = progress.filter(d => d.pct > 0);
      if (!filled.length) return 0;
      return Math.round(filled.reduce((sum, d) => sum + d.pct, 0) / filled.length);
    }),
  })),
  withMethods((store, habitsService = inject(HabitsService)) => ({
    async loadHabitsForDate(date: Date): Promise<void> {
      const sameDay = store.selectedDate().toDateString() === date.toDateString();
      // Keep the list only if it belongs to this day; otherwise it would show another day's items
      patchState(store, { isLoading: true, error: null, selectedDate: date, habits: sameDay ? store.habits() : [] });
      try {
        const habits = await habitsService.getHabitsForDate(date);
        // A slower answer for a day the user already left must not replace the current one
        if (store.selectedDate() !== date) return;
        patchState(store, { habits, isLoading: false });
      } catch (e) {
        if (store.selectedDate() !== date) return;
        patchState(store, { error: String(e), isLoading: false });
      }
    },

    async loadWeeklyProgress(): Promise<void> {
      const today = new Date();
      // Start from Monday of current week
      const day = today.getDay(); // 0=Sun, 1=Mon...
      const diff = day === 0 ? -6 : 1 - day;
      const monday = new Date(today);
      monday.setDate(today.getDate() + diff);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      try {
        const weeklyProgress = await habitsService.getWeeklyProgress(monday, sunday);
        patchState(store, { weeklyProgress });
      } catch {
        // non-critical, swallow
      }
    },

    async toggleHabitCompletion(habitId: string): Promise<void> {
      const current = store.habits().find((h) => h.id === habitId);
      if (!current) return;
      patchState(store, {
        habits: store.habits().map((h) => h.id === habitId ? { ...h, completed: !h.completed } : h),
      });
      try {
        await habitsService.toggleCompletion(habitId, store.selectedDate());
      } catch {
        patchState(store, {
          habits: store.habits().map((h) => h.id === habitId ? { ...h, completed: current.completed } : h),
        });
      }
    },

    async createHabit(dto: CreateHabitDto): Promise<void> {
      const habit = await habitsService.createHabit(dto);
      patchState(store, { habits: [...store.habits(), { ...habit, completed: false, logId: null }] });
    },

    async deleteHabit(id: string): Promise<void> {
      const snapshot = store.habits();
      patchState(store, { habits: snapshot.filter(h => h.id !== id) });
      try {
        await habitsService.deactivateHabit(id);
      } catch {
        patchState(store, { habits: snapshot });
      }
    },

    async updateHabit(id: string, updates: CreateHabitDto): Promise<void> {
      const snapshot = store.habits();
      patchState(store, {
        habits: snapshot.map(h => h.id === id ? { ...h, ...updates } : h),
      });
      try {
        const updated = await habitsService.updateHabit(id, updates);
        patchState(store, {
          habits: store.habits().map(h =>
            h.id === id ? { ...updated, completed: h.completed, logId: h.logId } : h
          ),
        });
      } catch {
        patchState(store, { habits: snapshot });
      }
    },

    async reorderHabits(reordered: HabitWithCompletion[]): Promise<void> {
      const snapshot = store.habits();
      patchState(store, { habits: reordered });
      try {
        const updates = reordered.map((h, i) => ({ id: h.id, position: i + 1 }));
        await habitsService.reorderHabits(updates);
      } catch {
        patchState(store, { habits: snapshot });
      }
    },
  }))
);
