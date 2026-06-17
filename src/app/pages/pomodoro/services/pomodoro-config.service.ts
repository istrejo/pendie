import { Injectable, computed, inject } from '@angular/core';
import type { PomodoroSettings } from '../../../store/pomodoro.store';
import { PomodoroStore } from '../../../store/pomodoro.store';

/**
 * Facade that isolates pomodoro settings logic from UI components.
 * Components delegate setting reads/writes here; the store is never
 * called directly from settings pages.
 */
@Injectable({ providedIn: 'root' })
export class PomodoroConfigService {
  private store = inject(PomodoroStore);

  readonly settings = this.store.settings;

  readonly focusDuration = computed(() => this.settings().focusDuration);
  readonly shortBreakDuration = computed(() => this.settings().shortBreakDuration);
  readonly longBreakDuration = computed(() => this.settings().longBreakDuration);
  readonly autoStartBreaks = computed(() => this.settings().autoStartBreaks);
  readonly autoStartFocus = computed(() => this.settings().autoStartFocus);
  readonly longBreakInterval = computed(() => this.settings().longBreakInterval);

  /** Minimum allowed value for the long-break interval stepper. */
  private static readonly INTERVAL_MIN = 1;
  /** Maximum allowed value for the long-break interval stepper. */
  private static readonly INTERVAL_MAX = 10;

  readonly canDecrementInterval = computed(
    () => this.longBreakInterval() > PomodoroConfigService.INTERVAL_MIN,
  );
  readonly canIncrementInterval = computed(
    () => this.longBreakInterval() < PomodoroConfigService.INTERVAL_MAX,
  );

  setFocusDuration(minutes: number): void {
    this.store.updateSettings({ focusDuration: minutes });
  }

  setShortBreakDuration(minutes: number): void {
    this.store.updateSettings({ shortBreakDuration: minutes });
  }

  setLongBreakDuration(minutes: number): void {
    this.store.updateSettings({ longBreakDuration: minutes });
  }

  toggleAutoStartBreaks(): void {
    this.store.updateSettings({ autoStartBreaks: !this.settings().autoStartBreaks });
  }

  toggleAutoStartFocus(): void {
    this.store.updateSettings({ autoStartFocus: !this.settings().autoStartFocus });
  }

  /** Increments long break interval, capped at INTERVAL_MAX. */
  incrementLongBreakInterval(): void {
    const current = this.settings().longBreakInterval;
    if (current < PomodoroConfigService.INTERVAL_MAX) {
      this.store.updateSettings({ longBreakInterval: current + 1 });
    }
  }

  /** Decrements long break interval, floored at INTERVAL_MIN. */
  decrementLongBreakInterval(): void {
    const current = this.settings().longBreakInterval;
    if (current > PomodoroConfigService.INTERVAL_MIN) {
      this.store.updateSettings({ longBreakInterval: current - 1 });
    }
  }
}
