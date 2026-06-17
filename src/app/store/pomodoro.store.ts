import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { computed } from '@angular/core';

export interface PomodoroSettings {
  focusDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  longBreakInterval: number;
}

const DEFAULT_SETTINGS: PomodoroSettings = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  autoStartBreaks: true,
  autoStartFocus: false,
  longBreakInterval: 4,
};

type SessionType = 'focus' | 'shortBreak' | 'longBreak';

interface PomodoroState {
  isRunning: boolean;
  timeRemaining: number;
  totalTime: number;
  sessionType: SessionType;
  sessionsCompleted: number;
  settings: PomodoroSettings;
  timerIntervalId: number | null;
}

function loadSettings(): PomodoroSettings {
  try {
    const raw = localStorage.getItem('pomodoro_settings');
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // corrupted data, fall back to defaults
  }
  return { ...DEFAULT_SETTINGS };
}

function persistSettings(s: PomodoroSettings): void {
  localStorage.setItem('pomodoro_settings', JSON.stringify(s));
}

function durationSeconds(type: SessionType, settings: PomodoroSettings): number {
  switch (type) {
    case 'focus':
      return settings.focusDuration * 60;
    case 'shortBreak':
      return settings.shortBreakDuration * 60;
    case 'longBreak':
      return settings.longBreakDuration * 60;
  }
}

function nextSessionType(
  current: SessionType,
  completed: number,
  settings: PomodoroSettings,
): SessionType {
  if (current === 'focus') {
    if (completed >= settings.longBreakInterval) {
      return 'longBreak';
    }
    return 'shortBreak';
  }
  return 'focus';
}

const initialSettings = loadSettings();
const initialTotal = durationSeconds('focus', initialSettings);

const initialState: PomodoroState = {
  isRunning: false,
  timeRemaining: initialTotal,
  totalTime: initialTotal,
  sessionType: 'focus',
  sessionsCompleted: 0,
  settings: initialSettings,
  timerIntervalId: null,
};

export const PomodoroStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    progress: computed(() => {
      const total = store.totalTime();
      if (total <= 0) return 0;
      return store.timeRemaining() / total;
    }),
    formattedTime: computed(() => {
      const seconds = store.timeRemaining();
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }),
  })),
  withMethods((store) => {
    function clearTimerInterval(): void {
      const id = store.timerIntervalId();
      if (id !== null) {
        clearInterval(id);
        patchState(store, { timerIntervalId: null });
      }
    }

    function tick(): void {
      const remaining = store.timeRemaining();
      if (remaining <= 0) {
        clearTimerInterval();
        patchState(store, { isRunning: false });
        handleSessionComplete();
        return;
      }
      patchState(store, { timeRemaining: remaining - 1 });
    }

    function handleSessionComplete(): void {
      const type = store.sessionType();
      const completed = store.sessionsCompleted();
      const settings = store.settings();

      try {
        const audio = new Audio();
        audio.src =
          'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACAf39/f4B/f3+AgH9/f3+Af39/gIB/f39/gH9/f4CAf39/f4B/f3+AgH9/f3+Af39/gIB/f39/gH9/f4CAf39/f4B/f3+AgH9/f3+Af39/gIB/f39/gH9/f4CAf39/f4B/f3+AgH9/f3+Af39/gIB/f39/gH9/f4CAf39/f4B/f3+AgH9/f3+Af39/gIB/f39/gH9/f4CAf39/f4B/f3+AgH9/f3+Af39/gIB/f39/gH9/f4CAf39/f4B/f3+AgH9/f3+Af39/gIB/f39/gH9/f4CAf39/f4B/f3+AgH9/f3+Af39/gIB/f39/gH9/f4CAf39/f4B/f3+AgH9/f3+Af39/gIB/f39/gH9/f4CAf39/f4B/f3+AgH9/f3+Af39/gIB/f39/gH9/f4CAf39/f4B/f3+AgH9/f3+Af39/gIB/f39/gH9/f4CAf39/f4B/f3+AgH9/f3+Af39/gIB/f39/gH9/f4CA';
        audio.play().catch((err) => {
          console.warn('Pomodoro session-end sound blocked by browser', err);
        });
      } catch (err) {
        console.warn('Pomodoro session-end sound unavailable', err);
      }

      let newCompleted = completed;
      if (type === 'focus') {
        newCompleted = completed + 1;
      }

      const nextType = nextSessionType(type, newCompleted, settings);
      const nextTotal = durationSeconds(nextType, settings);

      const autoStart =
        (nextType === 'focus' && settings.autoStartFocus) ||
        ((nextType === 'shortBreak' || nextType === 'longBreak') && settings.autoStartBreaks);

      patchState(store, {
        sessionType: nextType,
        sessionsCompleted: newCompleted >= settings.longBreakInterval ? 0 : newCompleted,
        timeRemaining: nextTotal,
        totalTime: nextTotal,
        isRunning: autoStart,
      });

      if (autoStart) {
        const id = window.setInterval(() => tick(), 1000);
        patchState(store, { timerIntervalId: id });
      }
    }

    return {
      startTimer(): void {
        if (store.isRunning()) return;
        clearTimerInterval();
        patchState(store, { isRunning: true });
        const id = window.setInterval(() => tick(), 1000);
        patchState(store, { timerIntervalId: id });
      },

      pauseTimer(): void {
        if (!store.isRunning()) return;
        clearTimerInterval();
        patchState(store, { isRunning: false });
      },

      resetTimer(): void {
        clearTimerInterval();
        const total = durationSeconds(store.sessionType(), store.settings());
        patchState(store, {
          isRunning: false,
          timeRemaining: total,
          totalTime: total,
        });
      },

      skipSession(): void {
        clearTimerInterval();
        handleSessionComplete();
      },

      updateSettings(partial: Partial<PomodoroSettings>): void {
        const current = store.settings();
        const updated: PomodoroSettings = { ...current, ...partial };
        persistSettings(updated);

        const type = store.sessionType();
        const newTotal = durationSeconds(type, updated);

        patchState(store, {
          settings: updated,
          timeRemaining: newTotal,
          totalTime: newTotal,
          isRunning: false,
        });
        clearTimerInterval();
      },

      loadSettings(): void {
        const s = loadSettings();
        const type = store.sessionType();
        const total = durationSeconds(type, s);
        patchState(store, {
          settings: s,
          timeRemaining: total,
          totalTime: total,
        });
      },
    };
  }),
);
