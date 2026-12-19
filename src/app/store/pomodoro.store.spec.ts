import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { PomodoroStore } from './pomodoro.store';
import { PomodoroNativeService } from '../pages/pomodoro/services/pomodoro-native.service';

describe('PomodoroStore — wall-clock timer', () => {
  let store: InstanceType<typeof PomodoroStore>;
  let mockNative: jasmine.SpyObj<PomodoroNativeService>;

  beforeEach(() => {
    mockNative = jasmine.createSpyObj<PomodoroNativeService>('PomodoroNativeService', [
      'startNativeSession',
      'pauseNativeSession',
      'endNativeSession',
    ]);
    (mockNative as any).platform = jasmine.createSpy('platform').and.returnValue('web');

    TestBed.configureTestingModule({
      providers: [{ provide: PomodoroNativeService, useValue: mockNative }],
    });
    store = TestBed.inject(PomodoroStore);
  });

  // ── 1.1 Initial state ─────────────────────────────────────

  it('should expose startedAt and endAt in state', () => {
    expect(store.startedAt).toBeDefined();
    expect(store.endAt).toBeDefined();
    expect(store.startedAt()).toBeNull();
    expect(store.endAt()).toBeNull();
  });

  // ── 1.2 Wall-clock tick ───────────────────────────────────

  it('should set startedAt and endAt on startTimer', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();

    expect(store.isRunning()).toBeTrue();
    expect(store.startedAt()).toBe(now);
    expect(store.endAt()).toBe(now + 25 * 60 * 1000); // 25 min focus by default
    expect(store.timeRemaining()).toBe(25 * 60);
  }));

  it('should compute timeRemaining from wall-clock on tick', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();

    (Date.now as jasmine.Spy).and.returnValue(now + 5_000);
    tick(1000);

    expect(store.timeRemaining()).toBe(1495);
  }));

  it('should not decrement — tick reads entirely from wall-clock anchors', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();
    (Date.now as jasmine.Spy).and.returnValue(now + 197_000);
    tick(1000);

    const expected = Math.ceil((25 * 60 * 1000 - 197_000) / 1000);
    expect(store.timeRemaining()).toBe(expected);
  }));

  it('should detect completion when wall-clock expires', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.updateSettings({ autoStartBreaks: false });
    store.startTimer();

    (Date.now as jasmine.Spy).and.returnValue(now + 25 * 60 * 1000 + 2000);
    tick(1000);

    expect(store.isRunning()).toBeFalse();
    expect(store.startedAt()).toBeNull();
    expect(store.endAt()).toBeNull();
    expect(store.sessionType()).not.toBe('focus');
    expect(store.timeRemaining()).toBe(5 * 60);
  }));

  // ── 1.2 Pause / Resume ────────────────────────────────────

  it('should clear startedAt and endAt on pause, preserve timeRemaining', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();
    tick(1000);
    store.pauseTimer();

    expect(store.isRunning()).toBeFalse();
    expect(store.startedAt()).toBeNull();
    expect(store.endAt()).toBeNull();
    expect(store.timeRemaining()).toBeGreaterThan(0);
    expect(store.timeRemaining()).toBeLessThanOrEqual(25 * 60);
  }));

  it('should be a no-op when pauseTimer called while not running', () => {
    const secondsBefore = store.timeRemaining();
    store.pauseTimer();

    expect(store.isRunning()).toBeFalse();
    expect(store.timeRemaining()).toBe(secondsBefore);
    expect(store.startedAt()).toBeNull();
    expect(store.endAt()).toBeNull();
  });

  it('should recalculate endAt from remaining time on resume', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();
    (Date.now as jasmine.Spy).and.returnValue(now + 10_000);
    tick(1000);

    const remainingBeforePause = store.timeRemaining();
    store.pauseTimer();

    const resumeNow = now + 40_000;
    (Date.now as jasmine.Spy).and.returnValue(resumeNow);

    store.startTimer();

    expect(store.isRunning()).toBeTrue();
    expect(store.startedAt()).toBe(resumeNow);
    expect(store.endAt()).toBe(resumeNow + remainingBeforePause * 1000);
  }));

  // ── 1.2 Reset ─────────────────────────────────────────────

  it('should clear anchors and reset timeRemaining on resetTimer', fakeAsync(() => {
    store.startTimer();
    tick(0);
    store.resetTimer();

    expect(store.isRunning()).toBeFalse();
    expect(store.startedAt()).toBeNull();
    expect(store.endAt()).toBeNull();
    expect(store.timeRemaining()).toBe(25 * 60);
  }));

  it('should reset even when timer is idle (no-op state preserved)', () => {
    store.resetTimer();

    expect(store.isRunning()).toBeFalse();
    expect(store.timeRemaining()).toBe(25 * 60);
    expect(store.startedAt()).toBeNull();
    expect(store.endAt()).toBeNull();
  });

  // ── 1.3 Background recovery ──────────────────────────────

  it('should recompute timeRemaining from wall-clock on recoverFromBackground', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();

    const resumeNow = now + 10 * 60 * 1000;
    (Date.now as jasmine.Spy).and.returnValue(resumeNow);

    store.recoverFromBackground();

    const expectedRemaining = Math.ceil((25 * 60 * 1000 - 10 * 60 * 1000) / 1000);
    expect(store.timeRemaining()).toBe(expectedRemaining);
    expect(store.isRunning()).toBeTrue();
  }));

  it('should trigger completion if recoverFromBackground detects expiry', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.updateSettings({ autoStartBreaks: false });
    store.startTimer();

    const resumeNow = now + 25 * 60 * 1000 + 3000;
    (Date.now as jasmine.Spy).and.returnValue(resumeNow);

    store.recoverFromBackground();

    expect(store.isRunning()).toBeFalse();
    expect(store.startedAt()).toBeNull();
    expect(store.endAt()).toBeNull();
    expect(store.sessionType()).not.toBe('focus');
  }));

  it('should be a no-op when recoverFromBackground called while not running', () => {
    store.recoverFromBackground();

    expect(store.isRunning()).toBeFalse();
    expect(store.timeRemaining()).toBe(25 * 60);
  });

  it('should handle recoverFromBackground with nearly-expired timer', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();

    const resumeNow = now + 25 * 60 * 1000 - 2000;
    (Date.now as jasmine.Spy).and.returnValue(resumeNow);

    store.recoverFromBackground();

    expect(store.isRunning()).toBeTrue();
    expect(store.timeRemaining()).toBe(2);
  }));

  // ── 1.5 Session completion transitions ────────────────────

  it('should increment sessionsCompleted when focus session completes', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();

    (Date.now as jasmine.Spy).and.returnValue(now + 25 * 60 * 1000 + 1);
    tick(1000);

    expect(store.sessionsCompleted()).toBe(1);
    expect(store.sessionType()).toBe('shortBreak');
    expect(store.timeRemaining()).toBe(5 * 60);
  }));

  it('should auto-start next session when autoStartBreaks is enabled', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();

    (Date.now as jasmine.Spy).and.returnValue(now + 25 * 60 * 1000 + 1);
    tick(1000);

    expect(store.isRunning()).toBeTrue();
    expect(store.sessionType()).toBe('shortBreak');
    expect(store.startedAt()).not.toBeNull();
    expect(store.endAt()).not.toBeNull();
  }));

  // ── Edge case: double start ───────────────────────────────

  it('should ignore startTimer when already running', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();
    const originalEndAt = store.endAt();

    store.startTimer();

    expect(store.endAt()).toBe(originalEndAt);
  }));

  // ── Native service wiring ─────────────────────────────────

  describe('native service wiring', () => {
    it('should call startNativeSession on startTimer', fakeAsync(() => {
      const now = 1_000_000_000_000;
      spyOn(Date, 'now').and.returnValue(now);

      store.startTimer();

      expect(mockNative.startNativeSession).toHaveBeenCalledWith('focus', now + 25 * 60 * 1000);
    }));

    it('should call pauseNativeSession with remaining seconds on pauseTimer', fakeAsync(() => {
      const now = 1_000_000_000_000;
      spyOn(Date, 'now').and.returnValue(now);
      store.startTimer();

      (Date.now as jasmine.Spy).and.returnValue(now + 5_000);
      tick(1000);

      const remaining = store.timeRemaining();
      store.pauseTimer();

      expect(mockNative.pauseNativeSession).toHaveBeenCalledWith(remaining);
    }));

    it('should call startNativeSession on resume (after pause clears anchors)', fakeAsync(() => {
      const now = 1_000_000_000_000;
      spyOn(Date, 'now').and.returnValue(now);
      store.startTimer();

      (Date.now as jasmine.Spy).and.returnValue(now + 5_000);
      tick(1000);
      store.pauseTimer();

      mockNative.startNativeSession.calls.reset();
      mockNative.pauseNativeSession.calls.reset();

      const resumeNow = now + 30_000;
      (Date.now as jasmine.Spy).and.returnValue(resumeNow);

      store.startTimer();

      expect(mockNative.startNativeSession).toHaveBeenCalled();
    }));

    it('should call endNativeSession on resetTimer', () => {
      store.startTimer();
      store.resetTimer();

      expect(mockNative.endNativeSession).toHaveBeenCalled();
    });

    it('should call endNativeSession when session completes', fakeAsync(() => {
      const now = 1_000_000_000_000;
      spyOn(Date, 'now').and.returnValue(now);

      store.updateSettings({ autoStartBreaks: false });
      store.startTimer();

      (Date.now as jasmine.Spy).and.returnValue(now + 25 * 60 * 1000 + 1);
      tick(1000);

      expect(mockNative.endNativeSession).toHaveBeenCalled();
    }));

    it('should not call native service when startTimer is a no-op (already running)', () => {
      store.startTimer();
      mockNative.startNativeSession.calls.reset();

      store.startTimer(); // second call — should be no-op

      expect(mockNative.startNativeSession).not.toHaveBeenCalled();
    });

    it('should not call pauseNativeSession when pauseTimer is a no-op (not running)', () => {
      store.pauseTimer(); // not running

      expect(mockNative.pauseNativeSession).not.toHaveBeenCalled();
    });
  });

  // ── Focus task and active session ─────────────────────────

  it('is active while running, paused midway or on a break, and idle otherwise', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);
    expect(store.isActive()).toBeFalse();

    store.startTimer();
    expect(store.isActive()).toBeTrue();

    (Date.now as jasmine.Spy).and.returnValue(now + 60_000);
    tick(1000);
    store.pauseTimer();
    expect(store.isActive()).toBeTrue();

    store.skipSession();
    store.pauseTimer();
    expect(store.sessionType()).toBe('shortBreak');
    expect(store.isActive()).toBeTrue();
  }));

  it('keeps the focus task through a break and drops it when the session ends', fakeAsync(() => {
    store.setFocusTask({ id: 't', title: 'Write', subtaskIds: [] });
    store.startTimer();
    store.skipSession();
    expect(store.focusTask()?.id).toBe('t');

    store.endSession();
    expect(store.focusTask()).toBeNull();
    expect(store.sessionType()).toBe('focus');
    expect(store.isActive()).toBeFalse();
    expect(mockNative.endNativeSession).toHaveBeenCalled();
  }));
});
