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
  plugin: 'live-activity';
  operation: 'start' | 'update' | 'end';
  message: string;
}
