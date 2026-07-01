## Exploration: Pomodoro Timer Status Visibility via iOS Dynamic Island & Android Notification

### Current State

**Pomodoro architecture** (Angular 20 + Ionic 8 + Capacitor 8):

- `PomodoroStore` (`src/app/store/pomodoro.store.ts`) — NgRx `signalStore` (`{providedIn: 'root'}`). Holds timer state (`isRunning`, `timeRemaining`, `totalTime`, `sessionType`, `sessionsCompleted`, `settings`). Timer runs via `window.setInterval` at 1-second ticks. Settings persisted to `localStorage`. No platform-native integration whatsoever — zero Capacitor plugin usage.
- `PomodoroPage` (`src/app/pages/pomodoro/pomodoro.page.ts`) — reads store signals, renders SVG ring progress, has start/pause/reset/skip controls. Thin component, delegates to store.
- `PomodoroConfigService` (`src/app/pages/pomodoro/services/pomodoro-config.service.ts`) — facade isolating settings reads/writes from UI. Used by settings page.
- `PomodoroSettingsPage` (`src/app/pages/pomodoro/settings/pomodoro-settings.page.ts`) — Ionic range sliders for duration (1-60 min), toggles for auto-start, long-break-interval stepper.
- Routes: lazy-loaded under tabs (`pomodoro.routes.ts`).

**Critical limitation**: `window.setInterval` is a web API. It stops/pauses when the app is backgrounded on iOS, and is unreliable on Android even with the app in recents. There is currently NO mechanism for the timer to survive app exit or background suspension.

**Native project state**:
- iOS: Stock Capacitor 8 setup. `AppDelegate.swift` — boilerplate, no background mode capabilities configured. No Widget Extension exists.
- Android: Stock Capacitor 8 setup. `MainActivity.java` extends `BridgeActivity`. `AndroidManifest.xml` — no foreground service permissions or service declarations.
- No Capacitor plugins related to background, notifications, or Live Activities are currently installed (per `package.json`).

### Affected Areas

- `src/app/store/pomodoro.store.ts` — must introduce native plugin calls alongside `setInterval`; timer lifecycle must be coordinated across JS and native layers.
- `src/app/pages/pomodoro/pomodoro.page.ts` — may need to react to native events (notification tap, Live Activity interaction).
- `src/app/pages/pomodoro/services/` — likely needs a new `pomodoro-native.service.ts` to encapsulate platform-specific native plugin calls.
- `capacitor.config.ts` — will need plugin configuration entries (e.g., BackgroundRunner config if used).
- `android/app/src/main/AndroidManifest.xml` — needs `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE` (or appropriate type), `WAKE_LOCK`, `POST_NOTIFICATIONS` (Android 13+), `SCHEDULE_EXACT_ALARM`, and service/receiver declarations.
- `ios/App/App/AppDelegate.swift` — needs `BackgroundRunnerPlugin.registerBackgroundTask()` if using BackgroundRunner; needs `NSSupportsLiveActivities` in `Info.plist` if using Live Activities.
- `ios/` — new Widget Extension target required for Live Activities.
- `ios/App/App/Info.plist` — needs `NSSupportsLiveActivities: true`.
- `package.json` — new dependencies needed.

### Plugins Researched

1. **`capacitor-live-activity`** v8.2.0 (by kisimedia, MIT, 6 versions, peer: `@capacitor/core >=8.0.0`)
   - iOS only. Manages Live Activities via ActivityKit.
   - API: `startActivity()`, `updateActivity()`, `endActivity()`, `isAvailable()`, `isRunning()`, `listActivities()`.
   - Content stored as `Record<string, string>` — good for key/value timer state.
   - Requires: Widget Extension in Xcode with custom SwiftUI layout, iOS 16.2+, `NSSupportsLiveActivities` in Info.plist, Push Notifications + Background Modes capability.
   - `startActivityScheduled()` for iOS 26+ (future scheduling).
   - Push-to-start and push-to-update via APNs supported (requires server).
   - Good community support (2,144 weekly downloads).

2. **`@capawesome-team/capacitor-android-foreground-service`** v8.1.0 (by robingenz/Capawesome, MIT, 7,885 weekly downloads)
   - Android only. Runs a foreground service with persistent notification.
   - API: `startForegroundService()`, `updateForegroundService()`, `stopForegroundService()`, `createNotificationChannel()`, `moveToForeground()`.
   - Supports notification buttons, tap-to-open, notification channel management.
   - Requires: `FOREGROUND_SERVICE`, `WAKE_LOCK`, `SYSTEM_ALERT_WINDOW` permissions in `AndroidManifest.xml`. Service + receiver declarations inside `<application>`.
   - `updateForegroundService()` allows real-time notification updates (e.g., timer countdown text).
   - Reliable: 10 versions, active maintenance.

3. **`@capacitor/background-runner`** v3.0.0 (official Capacitor, Ionic Team, 42,744 weekly downloads)
   - Both iOS and Android. Headless JS environment for background work.
   - Event-based: `dispatchEvent(label, event, details)` → runner JS file handles it via `addEventListener`.
   - **NOT SUITABLE for persistent timers**: iOS max ~30s per execution; Android ~10 min but not guaranteed. Minimum repeat interval on Android is 15 minutes. Does NOT support Live Activities or foreground notifications natively (though local notifications can be sent from runner).
   - Best for: periodic sync, geolocation updates, silent push handling — NOT countdown timers.
   - Cannot be used as the primary timer engine for a 25/5-minute pomodoro.

4. **`@capacitor/local-notifications`** v8.2.0 (official Capacitor, Ionic Team)
   - Both platforms. Schedule and display local notifications.
   - API: `schedule()`, `cancel()`, `getDeliveredNotifications()`, `removeAllDeliveredNotifications()`.
   - Useful as COMPLEMENT: schedule a notification at session-end time to alert user even if app is backgrounded.
   - Already peer-compatible (`@capacitor/core >=8.0.0`).
   - Does NOT provide persistent status display (no Dynamic Island, no real-time notification updates).

### Approaches Compared

| # | Approach | Pros | Cons | Effort |
|---|----------|------|------|--------|
| **1** | **Hybrid community plugins**: `capacitor-live-activity` (iOS) + `@capawesome-team/capacitor-android-foreground-service` (Android) + `@capacitor/local-notifications` (both, for session-end alerts). Timer logic stays in `PomodoroStore` (JS `setInterval`), which updates Live Activity / foreground notification periodically. | Uses existing tested plugins. Minimal native code (just widget extension setup). Per-platform optimization. Active maintenance. Clear separation of concerns. | Widget extension configuration is manual (Xcode-only, cannot be automated via Capacitor sync). Android foreground service requires manual `AndroidManifest.xml` edits. Two different APIs to learn. Timer still relies on JS `setInterval` — if WebView gets throttled on Android even with foreground service, updates may lag. | **Medium** |
| **2** | **Custom native modules** (Swift + Kotlin): Write dedicated Capacitor plugins — one for iOS (ActivityKit-based Live Activity + background timer via `BGTaskScheduler`) and one for Android (foreground service with native `CountDownTimer` + notification). Timer logic runs natively, not in JS. | Full control over timer precision. Single unified API across platforms. Timer survives app termination on both platforms. No dependency on community plugins. | Massive effort — requires Swift/Kotlin expertise, plugin bridging boilerplate, Xcode/Gradle configuration. Maintenance burden. Duplicates timer logic (JS for UI, native for background). Essentially rewriting the whole timer system. | **High** |
| **3** | **`@capacitor/background-runner`** as timer backend: The store dispatches events to a background runner JS file that manages the timer. Live Activities and notifications triggered from runner. | Single plugin for background execution. Official Capacitor support. Cross-platform. | Background runner is NOT designed for real-time timers. iOS execution capped at ~30s — cannot run a 25-minute focus session. Android minimum repeat interval is 15 minutes — cannot tick every second. This approach is fundamentally incompatible with the requirement. | N/A |
| **4** | **Live Activity + local-notifications only** (iOS-focused, no Android foreground service): Start a Live Activity with the session end time. The ActivityKit widget auto-counts down via `Text(timerInterval:)` in SwiftUI. Schedule a local notification at session end. No foreground service on Android — just a local notification. | Simplest for iOS. Widget auto-countdown means no JS updates needed. Very low JS overhead. | No real-time Android notification status. Android users only get session-end notification, not live countdown. Inconsistent UX across platforms. iOS-only feature bias. | **Low-Medium** |

### Recommendation

**Approach 1 (Hybrid community plugins)** is the recommended path. It balances effort against feature completeness, uses well-maintained plugins (Capawesome has 7.8k weekly downloads, live-activity 2.1k), and keeps most of the logic in TypeScript/Angular where the team has expertise.

**Why not custom native modules (Approach 2)**: The Pomodoro timer is not a revenue-critical feature requiring millisecond precision. The community plugins provide sufficient reliability. The maintenance cost of custom native plugins is significantly higher than the marginal accuracy improvement.

**Why not Approach 3 (Background Runner)**: Fundamentally incompatible. Background tasks on mobile are designed for periodic bursts, not continuous countdowns.

**Architecture sketch for Approach 1**:

```
PomodoroStore (signalStore)
├── setInterval (1-second ticks) — continues to run for UI
├── PomodoroNativeService (new singleton)
│   ├── iOS: LiveActivity.startActivity/updateActivity/endActivity
│   │   └── Widget Extension renders Text(timerInterval:) for auto-countdown
│   ├── Android: ForegroundService.start/update/stop
│   │   └── updateForegroundService() called on every tick (title=remaining time)
│   └── Both: LocalNotifications.schedule() at session-end timestamp (backup alert)
├── On timer complete → endActivity() + stopForegroundService() + sound + local notification
└── On app resume → sync store state from elapsed wall-clock time (guard against drift)
```

**Timer synchronization strategy**:
- The store records `sessionStartTimestamp` (Date.now()) when timer starts.
- When the app resumes from background: compute `elapsed = Date.now() - sessionStartTimestamp`. Update `timeRemaining = Math.max(0, totalSeconds - elapsed)`. Apply session-complete logic if elapsed >= totalSeconds.
- This makes the timer robust against JS suspension — it always recovers to the correct wall-clock time.
- The native display (Live Activity / Android notification) shows end-time-based countdown, not per-second JS updates.

**Widget Extension design (iOS)**:
- The `capacitor-live-activity` plugin requires a Widget Extension target in Xcode.
- The widget's SwiftUI code must render a timer countdown using `Text(timerInterval: startDate...endDate, pauseTime: nil, countsDown: true)`.
- The plugin passes `endTimestamp` as a string via `contentState`. The widget converts it to `Date`.
- Auto-countdown works without any JS intervention while the app is backgrounded.
- When the app resumes, `updateActivity()` refreshes with current state.

**Android foreground service design**:
- Start foreground service when timer starts with `serviceType: "specialUse"` (most appropriate for productivity app — not location/microphone).
- On each JS tick (or every 5-10 seconds to reduce overhead), call `updateForegroundService()` with updated `body` showing MM:SS remaining.
- When timer ends → `stopForegroundService()` + local notification.
- `notificationTapped` listener brings user back to pomodoro page.
- On Android 14+, users CAN dismiss the notification (OS change). Accept this — the timer will still sync from wall-clock time on resume.

### Risks

1. **Widget Extension build complexity**: Xcode-only configuration cannot be automated via Capacitor CLI. The widget target must be manually created and maintained. If Capacitor regenerates the iOS project (`npx cap update ios`), the widget extension may require re-setup.
2. **`capacitor-live-activity` plugin maturity**: Only 6 versions published, single maintainer (kisimedia). If abandoned, would require migration to custom module or alternative. Mitigation: the plugin is MIT-licensed, forkable; its API surface is small (~10 methods).
3. **JS timer drift on Android**: Even with foreground service, Android may throttle WebView's `setInterval`. Mitigation: compute remaining time from wall-clock `sessionStartTimestamp` on each tick (not from decrementing). The notification can be updated less frequently (every 5s) to reduce overhead.
4. **`NSSupportsLiveActivities` entitlement**: May require App Store review justification. Pomodoro productivity use case is valid but needs documentation.
5. **Android foreground service restrictions (Android 14+)**: Users can dismiss foreground service notifications. The timer must survive notification dismissal — it won't crash the service, but visibility is lost. Mitigation: re-create notification on timer state changes; sync from wall-clock on resume.
6. **Testing limitations**: iOS Live Activities require a physical device (not simulator). Android foreground services can be tested on emulator but battery optimization behavior varies by OEM.
7. **No plugin handles both platforms**: Two separate plugins mean two different APIs, two sets of platform-specific code paths. Increases testing surface.

### Ready for Proposal

**Yes**. The exploration identified a clear recommended approach with well-understood tradeoffs. The next phase should be `sdd-propose` for change `pomodoro-native-status`, defining scope and approach formally. Key decisions for the proposal:
- Confirm Approach 1 (hybrid plugins) is the path
- Decide whether to keep JS `setInterval` + wall-clock sync, or add a native `CountDownTimer` in Android
- Define the widget extension's timer rendering strategy
- Scope whether session-end syncing to Supabase should be included (e.g., log completed pomodoro sessions)
