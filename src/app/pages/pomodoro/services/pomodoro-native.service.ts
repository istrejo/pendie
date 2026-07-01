import { Injectable, inject, InjectionToken } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { LiveActivity } from 'capacitor-live-activity';
import type { NativeSessionType } from '../models/native-pomodoro.model';

// ── Injection Tokens (exported for test mocking) ─────────────────────

export const CAPACITOR_CORE_TOKEN = new InjectionToken<typeof Capacitor>('CAPACITOR_CORE_TOKEN', {
  factory: () => Capacitor,
});

export const LIVE_ACTIVITY_TOKEN = new InjectionToken<typeof LiveActivity>('LIVE_ACTIVITY_TOKEN', {
  factory: () => LiveActivity,
});

// ── Helpers ───────────────────────────────────────────────────────────

function uniqueId(prefix: string): string {
  return `${prefix}${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// ── Service ───────────────────────────────────────────────────────────

/**
 * Bridges Capacitor native plugins for platform-specific timer visibility.
 *
 * - iOS:  LiveActivity.startActivity → Dynamic Island countdown.
 * - Android: no-op (no native foreground notification support).
 * - Web:   no-op (silent degradation).
 *
 * Every native call is wrapped in try/catch — a failure never blocks the JS timer.
 */
@Injectable({ providedIn: 'root' })
export class PomodoroNativeService {
  private readonly capacitor = inject(CAPACITOR_CORE_TOKEN);
  private readonly liveActivity = inject(LIVE_ACTIVITY_TOKEN);

  /** Cached platform string — lazily computed on first read. */
  private _platform: 'ios' | 'android' | 'web' | null = null;

  platform(): 'ios' | 'android' | 'web' {
    if (this._platform === null) {
      this._platform = this.detectPlatform();
    }
    return this._platform;
  }

  /**
   * Starts the native display for a new session.
   *
   * @param sessionType  'focus' | 'shortBreak' | 'longBreak'
   * @param endTimestamp  Epoch ms when the session is expected to end.
   */
  startNativeSession(sessionType: NativeSessionType, endTimestamp: number): void {
    if (this.platform() === 'ios') {
      this.safeCall('live-activity', 'start', () =>
        this.liveActivity.startActivity({
          id: uniqueId(`pendie-${sessionType}-`),
          attributes: { sessionType },
          contentState: {
            sessionType,
            remainingTime: String(Math.ceil((endTimestamp - Date.now()) / 1000)),
            isPaused: '0',
          },
        }),
      );
    }
  }

  /**
   * Updates the native display to reflect a paused timer.
   *
   * @param remainingSeconds  Seconds remaining at pause moment.
   */
  pauseNativeSession(remainingSeconds: number): void {
    if (this.platform() === 'ios') {
      this.safeCall('live-activity', 'update', () =>
        this.liveActivity.updateActivity({
          id: '*', // update the most recent activity
          contentState: {
            isPaused: '1',
            remainingTime: String(remainingSeconds),
          },
        }),
      );
    }
  }

  /**
   * Updates the native display to reflect a resumed timer.
   *
   * @param sessionType     'focus' | 'shortBreak' | 'longBreak'
   * @param newEndTimestamp  Epoch ms when the resumed session ends.
   */
  resumeNativeSession(sessionType: NativeSessionType, newEndTimestamp: number): void {
    if (this.platform() === 'ios') {
      this.safeCall('live-activity', 'update', () =>
        this.liveActivity.updateActivity({
          id: '*',
          contentState: {
            sessionType,
            remainingTime: String(Math.ceil((newEndTimestamp - Date.now()) / 1000)),
            isPaused: '0',
          },
        }),
      );
    }
  }

  /**
   * Ends the native display — ends live activity on iOS, no-op elsewhere.
   */
  endNativeSession(): void {
    if (this.platform() === 'ios') {
      this.safeCall('live-activity', 'end', () =>
        this.liveActivity.endActivity({
          id: '*',
          contentState: {},
        }),
      );
    }
  }

  // ── Private helpers ────────────────────────────────────────────────

  private detectPlatform(): 'ios' | 'android' | 'web' {
    try {
      if (!this.capacitor?.isNativePlatform()) return 'web';
      const platform = this.capacitor.getPlatform();
      if (platform === 'ios' || platform === 'android') return platform;
      return 'web';
    } catch {
      return 'web';
    }
  }

  /** Wrap a native plugin call in try/catch — logs on failure, never throws. */
  private safeCall(
    plugin: 'live-activity',
    operation: 'start' | 'update' | 'end',
    fn: () => void | Promise<void>,
  ): void {
    try {
      const result = fn();
      if (result instanceof Promise) {
        result.catch((err) => {
          console.warn(`[PomodoroNative] ${plugin}.${operation} failed:`, err);
        });
      }
    } catch (err) {
      console.warn(`[PomodoroNative] ${plugin}.${operation} failed:`, err);
    }
  }
}
