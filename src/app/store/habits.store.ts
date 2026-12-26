import { inject, computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { HabitsService, HabitWithCompletion, CreateHabitDto, HabitWeek } from '../core/services/habits/habits.service';
import { addDays, startOfWeek, toLocalDateString } from '../shared/utils/time.util';

export type HabitViewModel = HabitWithCompletion;

interface HabitsState {
  habits: HabitWithCompletion[];
  selectedDate: Date;
  /** All active habits with this week's completions; `habits` only holds those due on `selectedDate`. */
  week: HabitWeek[];
  isWeekLoading: boolean;
  weekError: string | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: HabitsState = {
  habits: [],
  selectedDate: new Date(),
  week: [],
  isWeekLoading: false,
  weekError: null,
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

    async loadWeek(): Promise<void> {
      const monday = startOfWeek(new Date());
      patchState(store, { isWeekLoading: true, weekError: null });
      try {
        patchState(store, { week: await habitsService.getWeek(monday, addDays(monday, 6)), isWeekLoading: false });
      } catch (e) {
        patchState(store, { weekError: String(e), isWeekLoading: false });
      }
    },

    async toggleToday(habitId: string): Promise<void> {
      const now = new Date();
      const today = toLocalDateString(now);
      const flip = () =>
        patchState(store, {
          week: store.week().map((h) => {
            if (h.id !== habitId) return h;
            const others = h.completedDates.filter((d) => d !== today);
            return { ...h, completedDates: others.length < h.completedDates.length ? others : [...others, today] };
          }),
        });
      flip();
      try {
        await habitsService.toggleCompletion(habitId, now);
      } catch {
        flip();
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
      patchState(store, {
        habits: [...store.habits(), { ...habit, completed: false, logId: null }],
        week: [...store.week(), { ...habit, completedDates: [] }],
      });
    },

    async deleteHabit(id: string): Promise<void> {
      const snapshot = { habits: store.habits(), week: store.week() };
      patchState(store, {
        habits: snapshot.habits.filter((h) => h.id !== id),
        week: snapshot.week.filter((h) => h.id !== id),
      });
      try {
        await habitsService.deactivateHabit(id);
      } catch {
        patchState(store, snapshot);
      }
    },

    async updateHabit(id: string, updates: CreateHabitDto): Promise<void> {
      const snapshot = { habits: store.habits(), week: store.week() };
      const apply = (changes: Partial<HabitWeek>) =>
        patchState(store, {
          habits: store.habits().map((h) => (h.id === id ? { ...h, ...changes } : h)),
          week: store.week().map((h) => (h.id === id ? { ...h, ...changes } : h)),
        });
      apply(updates);
      try {
        apply(await habitsService.updateHabit(id, updates));
      } catch (e) {
        // Rethrown so the form can report it and keep what was typed
        patchState(store, snapshot);
        throw e;
      }
    },

    async reorderHabits(reordered: HabitWeek[]): Promise<void> {
      const snapshot = store.week();
      patchState(store, { week: reordered });
      try {
        await habitsService.reorderHabits(reordered.map((h, i) => ({ id: h.id, position: i + 1 })));
      } catch {
        patchState(store, { week: snapshot });
      }
    },
  }))
);
