import { TestBed } from '@angular/core/testing';
import {
  PomodoroNativeService,
  CAPACITOR_CORE_TOKEN,
  LIVE_ACTIVITY_TOKEN,
} from './pomodoro-native.service';

describe('PomodoroNativeService', () => {
  let service: PomodoroNativeService;
  let mockCapacitor: { isNativePlatform: jasmine.Spy; getPlatform: jasmine.Spy };
  let mockLiveActivity: jasmine.SpyObj<{ startActivity: jasmine.Spy; updateActivity: jasmine.Spy; endActivity: jasmine.Spy }>;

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
  });

  function createService(): void {
    TestBed.configureTestingModule({
      providers: [
        PomodoroNativeService,
        { provide: CAPACITOR_CORE_TOKEN, useValue: mockCapacitor },
        { provide: LIVE_ACTIVITY_TOKEN, useValue: mockLiveActivity },
      ],
    });

    service = TestBed.inject(PomodoroNativeService);
  }

  // ── platform detection ─────────────────────────────────────────────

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

  // ── startNativeSession ─────────────────────────────────────────────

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
            remainingTime: jasmine.any(String),
            isPaused: '0',
          }),
        }),
      );
    });

    it('should be a no-op on Android', () => {
      configureAndroid();
      createService();
      service.startNativeSession('shortBreak', 1_800_000_000_000);

      expect(mockLiveActivity.startActivity).not.toHaveBeenCalled();
    });

    it('should be a no-op on web', () => {
      configureWeb();
      createService();
      service.startNativeSession('longBreak', 1_700_000_000_000);

      expect(mockLiveActivity.startActivity).not.toHaveBeenCalled();
    });
  });

  // ── pauseNativeSession ─────────────────────────────────────────────

  describe('pauseNativeSession', () => {
    it('should call LiveActivity.updateActivity with paused state on iOS', () => {
      configureIOS();
      createService();
      service.pauseNativeSession(720);

      expect(mockLiveActivity.updateActivity).toHaveBeenCalledWith(
        jasmine.objectContaining({
          contentState: jasmine.objectContaining({
            isPaused: '1',
            remainingTime: '720',
          }),
        }),
      );
    });

    it('should be a no-op on Android', () => {
      configureAndroid();
      createService();
      service.pauseNativeSession(720);

      expect(mockLiveActivity.updateActivity).not.toHaveBeenCalled();
    });

    it('should be a no-op on web', () => {
      configureWeb();
      createService();
      service.pauseNativeSession(720);

      expect(mockLiveActivity.updateActivity).not.toHaveBeenCalled();
    });
  });

  // ── resumeNativeSession ────────────────────────────────────────────

  describe('resumeNativeSession', () => {
    it('should call LiveActivity.updateActivity with resumed state on iOS', () => {
      configureIOS();
      createService();
      service.resumeNativeSession('focus', 1_700_000_000_000);

      expect(mockLiveActivity.updateActivity).toHaveBeenCalledWith(
        jasmine.objectContaining({
          contentState: jasmine.objectContaining({
            sessionType: 'focus',
            remainingTime: jasmine.any(String),
            isPaused: '0',
          }),
        }),
      );
    });

    it('should be a no-op on Android', () => {
      configureAndroid();
      createService();
      service.resumeNativeSession('shortBreak', 1_800_000_000_000);

      expect(mockLiveActivity.updateActivity).not.toHaveBeenCalled();
    });

    it('should be a no-op on web', () => {
      configureWeb();
      createService();
      service.resumeNativeSession('longBreak', 1_700_000_000_000);

      expect(mockLiveActivity.updateActivity).not.toHaveBeenCalled();
    });
  });

  // ── endNativeSession ───────────────────────────────────────────────

  describe('endNativeSession', () => {
    it('should call LiveActivity.endActivity on iOS', () => {
      configureIOS();
      createService();
      service.endNativeSession();

      expect(mockLiveActivity.endActivity).toHaveBeenCalledWith(
        jasmine.objectContaining({ id: jasmine.any(String) }),
      );
    });

    it('should be a no-op on Android', () => {
      configureAndroid();
      createService();
      service.endNativeSession();

      expect(mockLiveActivity.endActivity).not.toHaveBeenCalled();
    });

    it('should be a no-op on web', () => {
      configureWeb();
      createService();
      service.endNativeSession();

      expect(mockLiveActivity.endActivity).not.toHaveBeenCalled();
    });
  });

  // ── error handling (graceful degradation) ──────────────────────────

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

    it('should catch and log errors when LiveActivity.updateActivity fails on iOS', () => {
      configureIOS();
      mockLiveActivity.updateActivity.and.throwError('LiveActivity update crash');
      createService();

      expect(() => service.pauseNativeSession(720)).not.toThrow();
      expect(console.warn).toHaveBeenCalledWith(
        jasmine.stringMatching(/\[PomodoroNative\].*live-activity.*update/),
        jasmine.any(Error),
      );
    });

    it('should not throw on Android (graceful no-op)', () => {
      configureAndroid();
      createService();

      expect(() => service.startNativeSession('focus', 1_700_000_000_000)).not.toThrow();
      expect(() => service.pauseNativeSession(720)).not.toThrow();
      expect(() => service.resumeNativeSession('focus', 1_800_000_000_000)).not.toThrow();
      expect(() => service.endNativeSession()).not.toThrow();
    });
  });
});
