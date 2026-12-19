import { App } from '@capacitor/app';
import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { computed, inject } from '@angular/core';
import { PomodoroNativeService } from '../pages/pomodoro/services/pomodoro-native.service';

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

export interface FocusTask {
  id: string;
  title: string;
  subtaskIds: string[];
}

export type SessionType = 'focus' | 'shortBreak' | 'longBreak';

interface PomodoroState {
  isRunning: boolean;
  timeRemaining: number;
  totalTime: number;
  sessionType: SessionType;
  sessionsCompleted: number;
  settings: PomodoroSettings;
  timerIntervalId: number | null;
  /** What the user is focusing on; null for a plain timer. */
  focusTask: FocusTask | null;
  /** Epoch ms when the current timer started (or resumed). null when idle/paused. */
  startedAt: number | null;
  /** Epoch ms when the current session ends. Computed from startedAt + timeRemaining*1000. */
  endAt: number | null;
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

export function durationSeconds(type: SessionType, settings: PomodoroSettings): number {
  switch (type) {
    case 'focus':
      return settings.focusDuration * 60;
    case 'shortBreak':
      return settings.shortBreakDuration * 60;
    case 'longBreak':
      return settings.longBreakDuration * 60;
  }
}

export function nextSessionType(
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
  focusTask: null,
  startedAt: null,
  endAt: null,
};

export const PomodoroStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    /** A session the user can come back to: running, paused midway, or on a break. */
    isActive: computed(
      () => store.isRunning() || store.timeRemaining() < store.totalTime() || store.sessionType() !== 'focus',
    ),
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
    const native = inject(PomodoroNativeService);

    function clearTimerInterval(): void {
      const id = store.timerIntervalId();
      if (id !== null) {
        clearInterval(id);
        patchState(store, { timerIntervalId: null });
      }
    }

    /**
     * Reads current time from wall-clock anchors (`endAt` - `Date.now()`). No decrement.
     * Survives background suspension because every tick recomputes from absolute time,
     * not from a counter accumulated across `setInterval` calls.
     */
    function tick(): void {
      const endAt = store.endAt();
      if (endAt === null) {
        clearTimerInterval();
        return;
      }
      const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));

      if (remaining <= 0) {
        clearTimerInterval();
        patchState(store, { isRunning: false, startedAt: null, endAt: null, timeRemaining: 0 });
        handleSessionComplete();
        return;
      }

      patchState(store, { timeRemaining: remaining });
    }

    function handleSessionComplete(): void {
      native.endNativeSession();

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
        startedAt: null,
        endAt: null,
      });

      if (autoStart) {
        const now = Date.now();
        const endAt = now + nextTotal * 1000;
        patchState(store, { startedAt: now, endAt });
        const id = window.setInterval(() => tick(), 1000);
        patchState(store, { timerIntervalId: id });
      }
    }

    return {
      startTimer(): void {
        if (store.isRunning()) return;
        clearTimerInterval();
        const now = Date.now();
        const endAt = now + store.timeRemaining() * 1000;
        patchState(store, { isRunning: true, startedAt: now, endAt });
        native.startNativeSession(store.sessionType(), endAt);
        const id = window.setInterval(() => tick(), 1000);
        patchState(store, { timerIntervalId: id });
      },

      pauseTimer(): void {
        if (!store.isRunning()) return;
        clearTimerInterval();
        native.pauseNativeSession(store.timeRemaining());
        patchState(store, { isRunning: false, startedAt: null, endAt: null });
      },

      resetTimer(): void {
        clearTimerInterval();
        native.endNativeSession();
        const total = durationSeconds(store.sessionType(), store.settings());
        patchState(store, {
          isRunning: false,
          timeRemaining: total,
          totalTime: total,
          startedAt: null,
          endAt: null,
        });
      },

      setFocusTask(focusTask: FocusTask | null): void {
        patchState(store, { focusTask });
      },

      /** Leaves the cycle: back to an idle focus session with no task. */
      endSession(): void {
        clearTimerInterval();
        native.endNativeSession();
        const total = durationSeconds('focus', store.settings());
        patchState(store, {
          sessionType: 'focus',
          focusTask: null,
          isRunning: false,
          timeRemaining: total,
          totalTime: total,
          startedAt: null,
          endAt: null,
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
          startedAt: null,
          endAt: null,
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

      /**
       * Recomputes timeRemaining from wall-clock anchors after the app returns from
       * background. On iOS/Android `setInterval` pauses when the app is backgrounded;
       * this method synchronises the timer with real elapsed time.
       */
      recoverFromBackground(): void {
        if (!store.isRunning()) return;
        const endAt = store.endAt();
        if (endAt === null) return;

        const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));

        if (remaining <= 0) {
          clearTimerInterval();
          patchState(store, {
            isRunning: false,
            timeRemaining: 0,
            startedAt: null,
            endAt: null,
          });
          handleSessionComplete();
          return;
        }

        patchState(store, { timeRemaining: remaining });
        // Restart interval — the previous one may not fire reliably after background.
        clearTimerInterval();
        const now = Date.now();
        patchState(store, { startedAt: now });
        const id = window.setInterval(() => tick(), 1000);
        patchState(store, { timerIntervalId: id });
      },
    };
  }),
  withHooks({
    // Here and not in a page: the timer must catch up whichever screen is open
    onInit(store) {
      void App.addListener('resume', () => store.recoverFromBackground());
    },
  }),
);
