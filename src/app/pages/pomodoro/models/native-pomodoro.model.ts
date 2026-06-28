/** Session type passed to native display */
export type NativeSessionType = 'focus' | 'shortBreak' | 'longBreak';

/** Data passed between store and native service */
export interface NativeSessionPayload {
  sessionType: NativeSessionType;
  /** Epoch ms when the session is expected to end */
  endTimestamp: number;
}

/** Union of possible native service errors (for typed logging) */
export interface NativeServiceError {
  plugin: 'live-activity' | 'foreground-service' | 'local-notifications';
  operation: 'start' | 'update' | 'end' | 'schedule' | 'cancel';
  message: string;
}
