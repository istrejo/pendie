import { NativeSessionType, NativeSessionPayload, NativeServiceError } from './native-pomodoro.model';

describe('native-pomodoro.model — type contracts', () => {
  it('should allow NativeSessionType as a valid session-type literal', () => {
    const focusType: NativeSessionType = 'focus';
    const shortBreakType: NativeSessionType = 'shortBreak';
    const longBreakType: NativeSessionType = 'longBreak';

    expect(focusType).toBe('focus');
    expect(shortBreakType).toBe('shortBreak');
    expect(longBreakType).toBe('longBreak');
  });

  it('should accept a well-formed NativeSessionPayload', () => {
    const payload: NativeSessionPayload = {
      sessionType: 'focus',
      endTimestamp: 1_700_000_000_000,
    };

    expect(payload.sessionType).toBe('focus');
    expect(payload.endTimestamp).toBe(1_700_000_000_000);
  });

  it('should accept a well-formed NativeServiceError', () => {
    const error: NativeServiceError = {
      plugin: 'foreground-service',
      operation: 'start',
      message: 'Permission denied',
    };

    expect(error.plugin).toBe('foreground-service');
    expect(error.operation).toBe('start');
    expect(error.message).toBe('Permission denied');
  });
});
