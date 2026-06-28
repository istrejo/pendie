import { TestBed, fakeAsync, flushMicrotasks } from '@angular/core/testing';
import {
  PomodoroNativeService,
  CAPACITOR_CORE_TOKEN,
  LIVE_ACTIVITY_TOKEN,
  FOREGROUND_SERVICE_TOKEN,
  LOCAL_NOTIFICATIONS_TOKEN,
} from './pomodoro-native.service';

/**
 * Strict TDD — this spec verifies platform routing, error swallowing, and the service's
 * bridge contract per sdd/pomodoro-native-status/spec.
 */
describe('PomodoroNativeService', () => {
  let service: PomodoroNativeService;
  let mockCapacitor: { isNativePlatform: jasmine.Spy; getPlatform: jasmine.Spy };
  let mockLiveActivity: jasmine.SpyObj<{ startActivity: jasmine.Spy; updateActivity: jasmine.Spy; endActivity: jasmine.Spy }>;
  let mockForegroundService: jasmine.SpyObj<{ startForegroundService: jasmine.Spy; updateForegroundService: jasmine.Spy; stopForegroundService: jasmine.Spy }>;
  let mockLocalNotifications: jasmine.SpyObj<{ schedule: jasmine.Spy; cancel: jasmine.Spy }>;

  /** Renders the body pattern expected for a ForegroundService notification. */
  function expectAndroidBody(label: string): RegExp {
    return new RegExp(`^${label} — \\d+:\\d{2}$`);
  }

  function configureIOS(): void {
    mockCapacitor.isNativePlatform.and.returnValue(true);
    mockCapacitor.getPlatform.and.returnValue('ios');
  }

  function configureAndroid(): void {
    mockCapacitor.isNativePlatform.and.returnValue(true);
    mockCapacitor.getPlatform.and.returnValue('android');
  }

  function configureWeb(): void {
    mockCapacitor.isNativePlatform.and.returnValue(false);
    mockCapacitor.getPlatform.and.returnValue('web');
  }

  beforeEach(() => {
    mockCapacitor = {
      isNativePlatform: jasmine.createSpy('isNativePlatform'),
      getPlatform: jasmine.createSpy('getPlatform'),
    };

    mockLiveActivity = jasmine.createSpyObj('LiveActivity', [
      'startActivity',
      'updateActivity',
      'endActivity',
    ]);
    Object.values(mockLiveActivity).forEach((spy) => spy.and.returnValue(Promise.resolve()));

    mockForegroundService = jasmine.createSpyObj('ForegroundService', [
      'startForegroundService',
      'updateForegroundService',
      'stopForegroundService',
    ]);
    Object.values(mockForegroundService).forEach((spy) => spy.and.returnValue(Promise.resolve()));

    mockLocalNotifications = jasmine.createSpyObj('LocalNotifications', ['schedule', 'cancel']);
    mockLocalNotifications.schedule.and.returnValue(
      Promise.resolve({ notifications: [{ id: 99 }] }),
    );
    mockLocalNotifications.cancel.and.returnValue(Promise.resolve());
  });

  function createService(): void {
    TestBed.configureTestingModule({
      providers: [
        PomodoroNativeService,
        { provide: CAPACITOR_CORE_TOKEN, useValue: mockCapacitor },
        { provide: LIVE_ACTIVITY_TOKEN, useValue: mockLiveActivity },
        { provide: FOREGROUND_SERVICE_TOKEN, useValue: mockForegroundService },
        { provide: LOCAL_NOTIFICATIONS_TOKEN, useValue: mockLocalNotifications },
      ],
    });

    service = TestBed.inject(PomodoroNativeService);
  }

  // ── 2.3 platform detection ──────────────────────────────────────────

  describe('platform detection', () => {
    it('should detect iOS platform', () => {
      configureIOS();
      createService();
      expect(service.platform()).toBe('ios');
    });

    it('should detect Android platform', () => {
      configureAndroid();
      createService();
      expect(service.platform()).toBe('android');
    });

    it('should fall back to web when not native', () => {
      configureWeb();
      createService();
      expect(service.platform()).toBe('web');
    });

    it('should fall back to web when Capacitor throws', () => {
      mockCapacitor.isNativePlatform.and.callFake(() => {
        throw new Error('unavailable');
      });
      createService();
      expect(service.platform()).toBe('web');
    });
  });

  // ── 2.3 startNativeSession ──────────────────────────────────────────

  describe('startNativeSession', () => {
    it('should call LiveActivity.startActivity on iOS', () => {
      configureIOS();
      createService();
      service.startNativeSession('focus', 1_700_000_000_000);

      expect(mockLiveActivity.startActivity).toHaveBeenCalledWith(
        jasmine.objectContaining({
          id: jasmine.stringMatching(/^pendie-focus-/),
          contentState: jasmine.objectContaining({
            sessionType: 'focus',
            endTimestamp: '1700000000000',
          }),
        }),
      );
    });

    it('should call ForegroundService.startForegroundService + schedule local notification on Android', async () => {
      configureAndroid();
      createService();
      service.startNativeSession('shortBreak', 1_800_000_000_000);

      expect(mockForegroundService.startForegroundService).toHaveBeenCalledWith(
        jasmine.objectContaining({
          title: 'Short break',
          body: jasmine.stringMatching(expectAndroidBody('Short break')),
        }),
      );
      expect(mockLocalNotifications.schedule).toHaveBeenCalledWith(
        jasmine.objectContaining({
          notifications: jasmine.arrayContaining([
            jasmine.objectContaining({
              title: jasmine.stringMatching('Short break'),
              id: jasmine.any(Number),
              schedule: jasmine.objectContaining({
                at: new Date(1_800_000_000_000),
              }),
            }),
          ]),
        }),
      );
    });

    it('should be a no-op on web', () => {
      configureWeb();
      createService();
      service.startNativeSession('longBreak', 1_700_000_000_000);

      expect(mockLiveActivity.startActivity).not.toHaveBeenCalled();
      expect(mockForegroundService.startForegroundService).not.toHaveBeenCalled();
      expect(mockLocalNotifications.schedule).not.toHaveBeenCalled();
    });
  });

  // ── 2.3 pauseNativeSession ──────────────────────────────────────────

  describe('pauseNativeSession', () => {
    it('should call LiveActivity.updateActivity with paused state on iOS', () => {
      configureIOS();
      createService();
      service.pauseNativeSession(720);

      expect(mockLiveActivity.updateActivity).toHaveBeenCalledWith(
        jasmine.objectContaining({
          contentState: jasmine.objectContaining({
            isPaused: '1',
            timeRemaining: '720',
          }),
        }),
      );
    });

    it('should call ForegroundService.updateForegroundService with "Paused" on Android', () => {
      configureAndroid();
      createService();
      service.pauseNativeSession(720);

      expect(mockForegroundService.updateForegroundService).toHaveBeenCalledWith(
        jasmine.objectContaining({
          body: jasmine.stringMatching('12:00 — Paused'),
        }),
      );
    });

    it('should be a no-op on web', () => {
      configureWeb();
      createService();
      service.pauseNativeSession(720);

      expect(mockLiveActivity.updateActivity).not.toHaveBeenCalled();
      expect(mockForegroundService.updateForegroundService).not.toHaveBeenCalled();
    });
  });

  // ── 2.3 resumeNativeSession ─────────────────────────────────────────

  describe('resumeNativeSession', () => {
    it('should call LiveActivity.updateActivity with resumed state on iOS', () => {
      configureIOS();
      createService();
      service.resumeNativeSession('focus', 1_700_000_000_000);

      expect(mockLiveActivity.updateActivity).toHaveBeenCalledWith(
        jasmine.objectContaining({
          contentState: jasmine.objectContaining({
            sessionType: 'focus',
            endTimestamp: '1700000000000',
            isPaused: '0',
          }),
        }),
      );
    });

    it('should call ForegroundService.updateForegroundService + reschedule notification on Android', async () => {
      configureAndroid();
      createService();
      service.resumeNativeSession('shortBreak', 1_800_000_000_000);

      expect(mockForegroundService.updateForegroundService).toHaveBeenCalledWith(
        jasmine.objectContaining({
          body: jasmine.stringMatching(expectAndroidBody('Short break')),
        }),
      );
      expect(mockLocalNotifications.schedule).toHaveBeenCalled();
    });

    it('should be a no-op on web', () => {
      configureWeb();
      createService();
      service.resumeNativeSession('longBreak', 1_700_000_000_000);

      expect(mockLiveActivity.updateActivity).not.toHaveBeenCalled();
      expect(mockForegroundService.updateForegroundService).not.toHaveBeenCalled();
    });
  });

  // ── 2.3 endNativeSession ────────────────────────────────────────────

  describe('endNativeSession', () => {
    it('should call LiveActivity.endActivity on iOS', () => {
      configureIOS();
      createService();
      service.endNativeSession();

      expect(mockLiveActivity.endActivity).toHaveBeenCalledWith(
        jasmine.objectContaining({ id: jasmine.any(String) }),
      );
    });

    it('should call ForegroundService.stopForegroundService on Android', () => {
      configureAndroid();
      createService();
      service.endNativeSession();

      expect(mockForegroundService.stopForegroundService).toHaveBeenCalled();
    });

    it('should be a no-op on web', () => {
      configureWeb();
      createService();
      service.endNativeSession();

      expect(mockLiveActivity.endActivity).not.toHaveBeenCalled();
      expect(mockForegroundService.stopForegroundService).not.toHaveBeenCalled();
    });
  });

  // ── 2.6 error handling (graceful degradation) ───────────────────────

  describe('error handling (graceful degradation)', () => {
    beforeEach(() => {
      spyOn(console, 'warn');
    });

    it('should catch and log errors when LiveActivity.startActivity fails on iOS', () => {
      configureIOS();
      mockLiveActivity.startActivity.and.throwError('LiveActivity crash');
      createService();

      expect(() => service.startNativeSession('focus', 1_700_000_000_000)).not.toThrow();
      expect(console.warn).toHaveBeenCalledWith(
        jasmine.stringMatching(/\[PomodoroNative\].*live-activity.*start/),
        jasmine.any(Error),
      );
    });

    it('should catch and log errors when ForegroundService.startForegroundService fails on Android', () => {
      configureAndroid();
      mockForegroundService.startForegroundService.and.throwError('FS crash');
      createService();

      expect(() => service.startNativeSession('focus', 1_700_000_000_000)).not.toThrow();
      expect(console.warn).toHaveBeenCalledWith(
        jasmine.stringMatching(/\[PomodoroNative\].*foreground-service.*start/),
        jasmine.any(Error),
      );
    });

    it('should catch and log errors when LocalNotifications.schedule fails on Android', fakeAsync(() => {
      configureAndroid();
      mockLocalNotifications.schedule.and.returnValue(Promise.reject(new Error('LN schedule crash')));
      createService();

      service.startNativeSession('focus', 1_700_000_000_000);
      flushMicrotasks();

      expect(console.warn).toHaveBeenCalledWith(
        jasmine.stringMatching(/\[PomodoroNative\].*local-notifications.*schedule/),
        jasmine.any(Error),
      );
    }));

    it('should catch and log errors when endNativeSession fails on Android', () => {
      configureAndroid();
      mockForegroundService.stopForegroundService.and.throwError('stop crash');
      createService();

      expect(() => service.endNativeSession()).not.toThrow();
      expect(console.warn).toHaveBeenCalledWith(
        jasmine.stringMatching(/\[PomodoroNative\].*foreground-service.*end/),
        jasmine.any(Error),
      );
    });
  });
});
