# Design: Pomodoro Native Status

## Technical Approach

Introduce wall-clock timer recovery in `PomodoroStore` and a new `PomodoroNativeService` that bridges three Capacitor plugins. Timer accuracy comes from wall-clock `startedAt`/`endAt` anchors — every tick recomputes `timeRemaining` from `endAt - Date.now()` instead of decrementing. The native service routes calls to `capacitor-live-activity` (iOS), `@capawesome-team/capacitor-android-foreground-service` (Android), and `@capacitor/local-notifications` (both). The store calls native service methods on lifecycle events; the native service never drives the store.

```
┌───────────────────────────────────────────────┐
│              PomodoroStore (signalStore)        │
│  state: startedAt, endAt, timeRemaining, ...   │
│  tick(): remaining = ceil((endAt-Date.now())/1s)│
│  ┌─ startTimer() ──→ native.startNativeSession │
│  ├─ pauseTimer() ──→ native.pauseNativeSession │
│  ├─ resetTimer() ──→ native.endNativeSession   │
│  └─ onResume() ────→ sync from wall-clock      │
└─────────────┬─────────────────────────────────┘
              │ inject(PomodoroNativeService)
┌─────────────▼─────────────────────────────────┐
│          PomodoroNativeService                  │
│  detectPlatform() → 'ios'|'android'|'web'      │
│  ┌─ startNativeSession(type, endTs)            │
│  │   iOS: LiveActivity.startActivity(...)      │
│  │   Android: ForegroundService.start(...)     │
│  │   Both: LocalNotifications.schedule(...)    │
│  ├─ pauseNativeSession(remaining)              │
│  │   iOS: LiveActivity.updateActivity(...)     │
│  │   Android: ForegroundService.update(...)    │
│  ├─ resumeNativeSession(type, newEndTs)        │
│  │   Same as start but with update semantics   │
│  └─ endNativeSession()                         │
│      iOS: LiveActivity.endActivity(...)        │
│      Android: ForegroundService.stop(...)      │
│      Both: LocalNotifications.cancel(...)      │
└───────────────────────────────────────────────┘
```

## Architecture Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Service location | `pages/pomodoro/services/pomodoro-native.service.ts` | Feature-only service — no other page needs native timer display. Follows project rule: shared services go in `core/`, feature-only in page folder. |
| Timer truth source | `PomodoroStore` is sole source of truth; native service is read-only bridge | Single source of truth prevents sync bugs. Native plugins are displays, not controllers. |
| Wall-clock vs decrement | Wall-clock (`endAt - Date.now()`) every tick | Survives background suspension without additional infrastructure. No need for Capacitor `App` listener polling — tick itself corrects. |
| Android notification update rate | Every 10 ticks (~10 seconds) | Matches spec "at least every 10s". Balances accuracy with battery/overhead. |
| Platform detection | `Capacitor.isNativePlatform()` at service construction time, cached | One-time detection, no per-call overhead. |
| State machine | No new `paused` state field — `isRunning=false` + `startedAt=null` means paused | Minimizes state diff. Existing `isRunning` boolean already encodes running/paused. |
| No NgModule | `@Injectable({ providedIn: 'root' })` on native service | Project uses standalone components only; `PomodoroConfigService` already uses this pattern. |

## Data Flow — Start/Pause/Resume/Complete

```
START:
  User taps Start → PomodoroPage.toggleTimer() → store.startTimer()
  store: startedAt=now, endAt=now+total, isRunning=true, setInterval(tick,1s)
  store → native.startNativeSession('focus', endAt.getTime())
    iOS: LiveActivity.startActivity({ endTimestamp, sessionType })
    Android: ForegroundService.start({ title:"Focus", body:"25:00", serviceType:"specialUse" })
    Both: LocalNotifications.schedule({ at: endAt, title:"Focus complete" })

PAUSE:
  User taps Pause → store.pauseTimer()
  store: isRunning=false, clearInterval
  store → native.pauseNativeSession(timeRemaining)
    iOS: LiveActivity.updateActivity({ remainingSeconds, isPaused:"1" })
    Android: ForegroundService.update({ body:"18:30 — Paused" })
    Both: LocalNotifications.cancel(endNotificationId)

RESUME:
  User taps Start → store.startTimer()
  store: startedAt=now, endAt=now+timeRemaining*1000, isRunning=true, setInterval(tick,1s)
  store → native.resumeNativeSession('focus', endAt.getTime())
    iOS: LiveActivity.updateActivity({ endTimestamp, isPaused:"0" })
    Android: ForegroundService.update({ body:"18:30" })

COMPLETE (tick detects remaining ≤ 0):
  store: clearInterval → handleSessionComplete()
  store → native.endNativeSession()
    iOS: LiveActivity.endActivity()
    Android: ForegroundService.stop()
    Both: LocalNotifications.cancel(endNotificationId)
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `src/app/pages/pomodoro/services/pomodoro-native.service.ts` | **Create** | Platform bridge: wraps LiveActivity, ForegroundService, LocalNotifications behind a unified API. `@Injectable({ providedIn: 'root' })`. |
| `src/app/pages/pomodoro/services/pomodoro-native.types.ts` | **Create** | `NativeSessionPayload`, `SessionType` type exports. |
| `src/app/store/pomodoro.store.ts` | **Modify** | Add `startedAt: number \| null`, `endAt: number \| null` to state. Replace decrement tick with wall-clock compute. Inject `PomodoroNativeService`. Call native methods on lifecycle events. Add `recoverFromBackground()`. |
| `src/app/pages/pomodoro/pomodoro.page.ts` | **Modify** | Inject `PomodoroNativeService`. Register `App.addListener('resume')` in constructor → calls `store.recoverFromBackground()`. |
| `package.json` | **Modify** | Add 3 dependencies. |
| `capacitor.config.ts` | **Modify** | Add plugin config entries for all three plugins. |
| `android/app/src/main/AndroidManifest.xml` | **Modify** | Permissions: `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE`, `POST_NOTIFICATIONS`, `WAKE_LOCK`. Service + receiver declarations. |
| `ios/App/App/Info.plist` | **Modify** | `NSSupportsLiveActivities: true`. |
| `ios/LiveActivityWidget/` | **Create** | Widget Extension target with SwiftUI layout using `Text(timerInterval:)`. |

## Interfaces / Contracts

```typescript
// src/app/pages/pomodoro/services/pomodoro-native.types.ts

/** Session type passed to native display */
export type NativeSessionType = 'focus' | 'shortBreak' | 'longBreak';

/** Data passed between store and native service */
export interface NativeSessionPayload {
  sessionType: NativeSessionType;
  endTimestamp: number;  // epoch ms
}

/** Union of possible native service errors (for typed logging) */
export interface NativeServiceError {
  plugin: 'live-activity' | 'foreground-service' | 'local-notifications';
  operation: 'start' | 'update' | 'end' | 'schedule' | 'cancel';
  message: string;
}
```

```typescript
// PomodoroState additions (in pomodoro.store.ts)
interface PomodoroState {
  // ... existing fields
  startedAt: number | null;  // Date.now() when timer started/resumed
  endAt: number | null;      // startedAt + (timeRemaining * 1000)
  endNotificationId: number | null;  // local-notifications schedule ID
}
```

## Error Handling Strategy

- **Construction**: `PomodoroNativeService` constructor wraps `Capacitor.isNativePlatform()` in try/catch. If `Capacitor` is undefined (browser), `platform = 'web'`.
- **Every native call**: wrapped in try/catch. On error → `console.warn('[PomodoroNative] {plugin}.{operation} failed:', err)` → return void. Timer continues in UI-only mode.
- **No user-facing errors**: native display is an enhancement, not a requirement. Silent degradation.
- **Sentry/analytics**: not in scope. Console-only logging.

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Unit — Store | Wall-clock tick logic, state machine transitions, background recovery math | Pure Jasmine tests on `PomodoroStore`. Mock `Date.now()`. No native dependencies. |
| Unit — NativeService | Platform routing, error swallowing, bridge contract | Mock all 3 plugins. Test that `startNativeSession()` calls `LiveActivity.startActivity` on iOS, `ForegroundService.start` on Android, no-op on web. Test error catch paths. |
| Integration | Store ↔ NativeService lifecycle | Test that store calls native methods at correct times. Use Jasmine spy on native service injected into store test. |
| E2E | Not feasible for native plugins | Manual testing on physical iOS/Android devices per spec scenarios. Widget layout verified in Xcode preview. |

## Platform-Specific Implementation Notes

### iOS Live Activity Widget Extension
- Widget target: `LiveActivityWidget` in Xcode, using WidgetKit + ActivityKit.
- SwiftUI layout: `Text(timerInterval: start...end, countsDown: true)` for auto-countdown.
- `Attributes` struct maps to plugin's `contentState` (key-value `Record<string, string>`):
  ```swift
  struct PomodoroAttributes: ActivityAttributes {
      struct ContentState: Codable, Hashable {
          var sessionType: String
          var endTimestamp: String  // ISO 8601 or epoch string
          var isPaused: String      // "1" or "0"
      }
  }
  ```
- Requires `NSSupportsLiveActivities: true` in Info.plist. Also enable "Push Notifications" capability in Xcode (required by ActivityKit even without APNs).

### Android Foreground Service
- Service type: `specialUse` (productivity app — not location/microphone/health).
- Notification channel: `pomodoro_timer` with importance `IMPORTANCE_LOW` (persistent but not intrusive).
- `AndroidManifest.xml` additions:
  ```xml
  <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
  <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
  <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
  <uses-permission android:name="android.permission.WAKE_LOCK" />
  ```
- Inside `<application>`: service + receiver declarations per Capawesome plugin docs.
- Android 14+: users can dismiss notification. Mitigation: `recoverFromBackground()` handles this; on resume `updateForegroundService()` re-creates if service still running.

## Open Questions — RESOLVED

- [x] **Widget Extension automated setup**: A fully automated CLI script is not feasible because Xcode target creation requires project-file manipulation (`project.pbxproj`), capabilities, and signing. The `ios-widget-setup.md` guide (343 lines) provides exact manual steps. As a partial automation, a `post-cap-update` script could patch `Info.plist` and copy widget Swift files back, but the Xcode target itself must be re-added manually after `npx cap update ios` removes it. **Resolution**: manual re-apply per guide; automation limited to file-copy helper.
- [x] **Android 14+ notification dismissal**: Accept UX loss combined with wall-clock recovery. If the user dismisses the foreground notification, the timer continues accurately via wall-clock synchronization. On the next lifecycle event (pause/resume/session-end), the notification is re-created or updated via `ForegroundService.updateForegroundService`. No proactive re-creation loop is needed — timer accuracy is the primary concern, not notification persistence. The `recoverFromBackground()` method in `PomodoroStore` already handles timer state recovery independently of notification state.
- [x] **iOS 26 `startActivityScheduled()`**: Defer. The iOS 26 API is not yet stable and requires a deployment target that does not exist publicly. Current implementation uses `LiveActivity.startActivity()` at timer start, which covers the immediate need. `startActivityScheduled()` (future scheduling without the app running) can be added as a follow-up change once iOS 26 ships and the API stabilizes. No code changes needed now.
