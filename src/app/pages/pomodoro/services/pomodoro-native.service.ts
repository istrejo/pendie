import { Injectable, inject, InjectionToken } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { LiveActivity } from 'capacitor-live-activity';
import { ForegroundService } from '@capawesome-team/capacitor-android-foreground-service';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { NativeSessionType } from '../models/native-pomodoro.model';

// ── Injection Tokens (exported for test mocking) ─────────────────────

export const CAPACITOR_CORE_TOKEN = new InjectionToken<typeof Capacitor>('CAPACITOR_CORE_TOKEN', {
  factory: () => Capacitor,
});

export const LIVE_ACTIVITY_TOKEN = new InjectionToken<typeof LiveActivity>('LIVE_ACTIVITY_TOKEN', {
  factory: () => LiveActivity,
});

export const FOREGROUND_SERVICE_TOKEN = new InjectionToken<typeof ForegroundService>(
  'FOREGROUND_SERVICE_TOKEN',
  { factory: () => ForegroundService },
);

export const LOCAL_NOTIFICATIONS_TOKEN = new InjectionToken<typeof LocalNotifications>(
  'LOCAL_NOTIFICATIONS_TOKEN',
  { factory: () => LocalNotifications },
);

// ── Helpers ───────────────────────────────────────────────────────────

const SESSION_LABELS: Record<NativeSessionType, string> = {
  focus: 'Focus',
  shortBreak: 'Short break',
  longBreak: 'Long break',
};

function uniqueId(prefix: string): string {
  return `${prefix}${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function formatMMSS(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ── Service ───────────────────────────────────────────────────────────

/**
 * Bridges Capacitor native plugins for platform-specific timer visibility.
 *
 * - iOS:     LiveActivity.startActivity → Dynamic Island countdown.
 * - Android: ForegroundService.startForegroundService → persistent notification.
 * - Web:     no-op (silent degradation).
 *
 * Every native call is wrapped in try/catch — a failure never blocks the JS timer.
 */
@Injectable({ providedIn: 'root' })
export class PomodoroNativeService {
  private readonly capacitor = inject(CAPACITOR_CORE_TOKEN);
  private readonly liveActivity = inject(LIVE_ACTIVITY_TOKEN);
  private readonly foregroundService = inject(FOREGROUND_SERVICE_TOKEN);
  private readonly localNotifications = inject(LOCAL_NOTIFICATIONS_TOKEN);

  /** Cached platform string — lazily computed on first read. */
  private _platform: 'ios' | 'android' | 'web' | null = null;

  platform(): 'ios' | 'android' | 'web' {
    if (this._platform === null) {
      this._platform = this.detectPlatform();
    }
    return this._platform;
  }

  /** Last scheduled local-notification ID (for cancellation). */
  private scheduledNotificationId: number | null = null;

  /**
   * Starts the native display for a new session.
   *
   * @param sessionType  'focus' | 'shortBreak' | 'longBreak'
   * @param endTimestamp  Epoch ms when the session is expected to end.
   */
  startNativeSession(sessionType: NativeSessionType, endTimestamp: number): void {
    const plat = this.platform();

    if (plat === 'ios') {
      this.safeCall('live-activity', 'start', () =>
        this.liveActivity.startActivity({
          id: uniqueId(`pendie-${sessionType}-`),
          attributes: { sessionType },
          contentState: {
            sessionType,
            endTimestamp: String(endTimestamp),
            isPaused: '0',
          },
        }),
      );
    }

    if (plat === 'android') {
      const label = SESSION_LABELS[sessionType];
      this.safeCall('foreground-service', 'start', () =>
        this.foregroundService.startForegroundService({
          id: 1,
          title: label,
          body: `${label} — ${formatMMSS(Math.ceil((endTimestamp - Date.now()) / 1000))}`,
          smallIcon: 'ic_launcher',
          serviceType: 'specialUse' as any,
        }),
      );
    }

    if (plat !== 'web') {
      const label = SESSION_LABELS[sessionType];
      this.safeCall('local-notifications', 'schedule', async () => {
        const result = await this.localNotifications.schedule({
          notifications: [
            {
              id: Date.now() % 2147483647, // fit in Android 32-bit int
              title: `${label} complete`,
              body: `Your ${label.toLowerCase()} session has finished.`,
              schedule: { at: new Date(endTimestamp) },
            },
          ],
        });
        if (result.notifications.length > 0) {
          this.scheduledNotificationId = result.notifications[0].id;
        }
      });
    }
  }

  /**
   * Updates the native display to reflect a paused timer.
   *
   * @param remainingSeconds  Seconds remaining at pause moment.
   */
  pauseNativeSession(remainingSeconds: number): void {
    const plat = this.platform();

    if (plat === 'ios') {
      this.safeCall('live-activity', 'update', () =>
        this.liveActivity.updateActivity({
          id: '*', // update the most recent activity
          contentState: {
            isPaused: '1',
            timeRemaining: String(remainingSeconds),
          },
        }),
      );
    }

    if (plat === 'android') {
      this.safeCall('foreground-service', 'update', () =>
        this.foregroundService.updateForegroundService({
          id: 1,
          title: 'Pendie',
          body: `${formatMMSS(remainingSeconds)} — Paused`,
          smallIcon: 'ic_launcher',
        }),
      );
    }

    if (plat !== 'web') {
      this.safeCall('local-notifications', 'cancel', () => this.cancelScheduled());
    }
  }

  /**
   * Updates the native display to reflect a resumed timer.
   *
   * @param sessionType     'focus' | 'shortBreak' | 'longBreak'
   * @param newEndTimestamp  Epoch ms when the resumed session ends.
   */
  resumeNativeSession(sessionType: NativeSessionType, newEndTimestamp: number): void {
    const plat = this.platform();

    if (plat === 'ios') {
      this.safeCall('live-activity', 'update', () =>
        this.liveActivity.updateActivity({
          id: '*',
          contentState: {
            sessionType,
            endTimestamp: String(newEndTimestamp),
            isPaused: '0',
          },
        }),
      );
    }

    if (plat === 'android') {
      const label = SESSION_LABELS[sessionType];
      this.safeCall('foreground-service', 'update', () =>
        this.foregroundService.updateForegroundService({
          id: 1,
          title: label,
          body: `${label} — ${formatMMSS(Math.ceil((newEndTimestamp - Date.now()) / 1000))}`,
          smallIcon: 'ic_launcher',
        }),
      );

      // Re-schedule the end notification for the new end time
      this.safeCall('local-notifications', 'schedule', async () => {
        const result = await this.localNotifications.schedule({
          notifications: [
            {
              id: Date.now() % 2147483647,
              title: `${label} complete`,
              body: `Your ${label.toLowerCase()} session has finished.`,
              schedule: { at: new Date(newEndTimestamp) },
            },
          ],
        });
        if (result.notifications.length > 0) {
          this.scheduledNotificationId = result.notifications[0].id;
        }
      });
    }

    // No-op on web — native display is only for iOS and Android.
  }

  /**
   * Ends the native display — stops foreground service, ends live activity,
   * and cancels any scheduled notification.
   */
  endNativeSession(): void {
    const plat = this.platform();

    if (plat === 'ios') {
      this.safeCall('live-activity', 'end', () =>
        this.liveActivity.endActivity({
          id: '*',
          contentState: {},
        }),
      );
    }

    if (plat === 'android') {
      this.safeCall('foreground-service', 'end', () =>
        this.foregroundService.stopForegroundService(),
      );
    }

    if (plat !== 'web') {
      this.safeCall('local-notifications', 'cancel', () => this.cancelScheduled());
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
    plugin: 'live-activity' | 'foreground-service' | 'local-notifications',
    operation: 'start' | 'update' | 'end' | 'schedule' | 'cancel',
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

  private cancelScheduled(): void {
    if (this.scheduledNotificationId === null) return;
    this.localNotifications
      .cancel({ notifications: [{ id: this.scheduledNotificationId }] })
      .catch(() => {
        // ignore cancel failures
      });
    this.scheduledNotificationId = null;
  }
}
