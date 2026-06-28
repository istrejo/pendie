import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { PomodoroStore } from './pomodoro.store';

describe('PomodoroStore — wall-clock timer', () => {
  let store: InstanceType<typeof PomodoroStore>;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(PomodoroStore);
  });

  // ── 1.1 Initial state ─────────────────────────────────────

  it('should expose startedAt, endAt, and endNotificationId in state', () => {
    expect(store.startedAt).toBeDefined();
    expect(store.endAt).toBeDefined();
    expect(store.endNotificationId).toBeDefined();
    expect(store.startedAt()).toBeNull();
    expect(store.endAt()).toBeNull();
    expect(store.endNotificationId()).toBeNull();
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

    // Advance "wall-clock" by 5 real seconds. Align Date.now() first.
    (Date.now as jasmine.Spy).and.returnValue(now + 5_000);

    // Simulate one tick firing
    tick(1000);

    // After 5 seconds elapsed, remaining = ceil((25*60*1000 - 5000)/1000) = ceil(1_495_000/1000) = 1495
    expect(store.timeRemaining()).toBe(1495);
  }));

  it('should not decrement — tick reads entirely from wall-clock anchors', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();

    // Advance wall-clock 3 min 17 seconds
    (Date.now as jasmine.Spy).and.returnValue(now + 197_000);

    tick(1000);

    const expected = Math.ceil((25 * 60 * 1000 - 197_000) / 1000);
    expect(store.timeRemaining()).toBe(expected);
  }));

  it('should detect completion when wall-clock expires', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    // Disable auto-start so timer stays idle after completion
    store.updateSettings({ autoStartBreaks: false });

    store.startTimer();

    // Advance past endAt
    (Date.now as jasmine.Spy).and.returnValue(now + 25 * 60 * 1000 + 2000);
    tick(1000);

    expect(store.isRunning()).toBeFalse();
    expect(store.startedAt()).toBeNull();
    expect(store.endAt()).toBeNull();
    // The session should have advanced (completion fired)
    expect(store.sessionType()).not.toBe('focus');
    expect(store.timeRemaining()).toBe(5 * 60); // shortBreak loaded
  }));

  // ── 1.2 Pause / Resume ────────────────────────────────────

  it('should clear startedAt and endAt on pause, preserve timeRemaining', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();
    tick(1000); // let interval start

    store.pauseTimer();

    expect(store.isRunning()).toBeFalse();
    expect(store.startedAt()).toBeNull();
    expect(store.endAt()).toBeNull();
    // timeRemaining was captured at pause moment (wall-clock read during last tick)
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

    // Start, then pause after 10 seconds of wall-clock
    store.startTimer();
    (Date.now as jasmine.Spy).and.returnValue(now + 10_000);
    tick(1000);

    const remainingBeforePause = store.timeRemaining();
    store.pauseTimer();

    // Advance clock by 30 seconds (simulate pause duration)
    const resumeNow = now + 40_000;
    (Date.now as jasmine.Spy).and.returnValue(resumeNow);

    store.startTimer(); // resume

    expect(store.isRunning()).toBeTrue();
    expect(store.startedAt()).toBe(resumeNow);
    expect(store.endAt()).toBe(resumeNow + remainingBeforePause * 1000);
  }));

  // ── 1.2 Reset ─────────────────────────────────────────────

  it('should clear anchors and reset timeRemaining on resetTimer', fakeAsync(() => {
    store.startTimer();
    tick(0); // let interval register
    store.resetTimer();

    expect(store.isRunning()).toBeFalse();
    expect(store.startedAt()).toBeNull();
    expect(store.endAt()).toBeNull();
    expect(store.endNotificationId()).toBeNull();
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

    // Simulate 10 minutes in background
    const resumeNow = now + 10 * 60 * 1000;
    (Date.now as jasmine.Spy).and.returnValue(resumeNow);

    store.recoverFromBackground();

    // Should recompute from endAt instead of stale interval
    const expectedRemaining = Math.ceil((25 * 60 * 1000 - 10 * 60 * 1000) / 1000);
    expect(store.timeRemaining()).toBe(expectedRemaining);
    expect(store.isRunning()).toBeTrue();
  }));

  it('should trigger completion if recoverFromBackground detects expiry', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    // Disable auto-start so timer stays idle after completion
    store.updateSettings({ autoStartBreaks: false });

    store.startTimer();

    // Advance past session end
    const resumeNow = now + 25 * 60 * 1000 + 3000;
    (Date.now as jasmine.Spy).and.returnValue(resumeNow);

    store.recoverFromBackground();

    // Completion should have fired — timer idle, session advanced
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

    // Simulate background — only 2 seconds left
    const resumeNow = now + 25 * 60 * 1000 - 2000;
    (Date.now as jasmine.Spy).and.returnValue(resumeNow);

    store.recoverFromBackground();

    // 2 seconds remaining, timer still running
    expect(store.isRunning()).toBeTrue();
    expect(store.timeRemaining()).toBe(2);
  }));

  // ── 1.5 Session completion transitions ────────────────────

  it('should increment sessionsCompleted when focus session completes', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    store.startTimer();

    // Advance past endAt
    (Date.now as jasmine.Spy).and.returnValue(now + 25 * 60 * 1000 + 1);
    tick(1000);

    expect(store.sessionsCompleted()).toBe(1);
    expect(store.sessionType()).toBe('shortBreak');
    expect(store.timeRemaining()).toBe(5 * 60); // shortBreak duration
  }));

  it('should auto-start next session when autoStartBreaks is enabled', fakeAsync(() => {
    const now = 1_000_000_000_000;
    spyOn(Date, 'now').and.returnValue(now);

    // Auto-start breaks is enabled by default
    store.startTimer();

    (Date.now as jasmine.Spy).and.returnValue(now + 25 * 60 * 1000 + 1);
    tick(1000);

    expect(store.isRunning()).toBeTrue(); // auto-started break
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

    // Second call
    store.startTimer();

    expect(store.endAt()).toBe(originalEndAt);
  }));
});
