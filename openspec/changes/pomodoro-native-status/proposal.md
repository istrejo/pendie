# Proposal: Pomodoro Native Status (Dynamic Island & Foreground Notification)

## Intent

The Pomodoro timer currently runs on `window.setInterval`, which pauses when the app is backgrounded on iOS and is unreliable on Android. Users lose timer visibility and accuracy when they switch apps or lock their device. This change brings the timer to the native status layer: iOS Dynamic Island via Live Activities, and Android via a persistent foreground-service notification, while making the timer resilient to background suspension through wall-clock synchronization.

## Scope

### In Scope
- Add `PomodoroNativeService` to encapsulate platform-specific plugin calls.
- Integrate `capacitor-live-activity` (iOS) with a Widget Extension for Dynamic Island countdown.
- Integrate `@capawesome-team/capacitor-android-foreground-service` (Android) for persistent notification.
- Integrate `@capacitor/local-notifications` (both) for session-end alerts.
- Refactor `PomodoroStore` to use `startedAt` + `duration` wall-clock strategy; recover correct remaining time on app resume.
- Update `AndroidManifest.xml` with foreground-service permissions and declarations.
- Update `Info.plist` with `NSSupportsLiveActivities`.
- Update `capacitor.config.ts` with plugin configs if required.

### Out of Scope
- Custom native plugins (Swift/Kotlin) — community plugins are sufficient.
- Session history sync to Supabase (session logging is a future feature).
- Push-to-start or push-to-update via APNs.
- Native sound playback from notification/Live Activity — deferred to session-end local notification only.

## Capabilities

### New Capabilities
- `pomodoro-native-status`: Platform-native timer visibility via iOS Live Activities and Android foreground notifications, with session-end local alerts.

### Modified Capabilities
- `pomodoro-timer`: Timer accuracy and background resilience — switches from decrement-based `setInterval` to wall-clock `startedAt + duration` recovery.

## Approach

Use **hybrid community plugins (Approach 1)**. Keep timer logic in TypeScript (`PomodoroStore`) with `setInterval` for UI updates, but record `startedAt` on start. On app resume, recompute `timeRemaining` from wall-clock elapsed time. A new `PomodoroNativeService` bridges to native plugins:

- **iOS**: `LiveActivity.startActivity({ endTimestamp, sessionType })` on start; `updateActivity()` on pause/resume; `endActivity()` on complete. Widget Extension uses `Text(timerInterval:)` for auto-countdown without per-second JS updates.
- **Android**: `ForegroundService.start()` on start with `serviceType: "specialUse"`; `updateForegroundService()` every 5–10 s with remaining time; `stopForegroundService()` on complete. Tap opens app.
- **Both**: `LocalNotifications.schedule()` at `startedAt + duration` as a backup end-of-session alert.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/app/store/pomodoro.store.ts` | Modified | Wall-clock sync; native service calls on lifecycle events. |
| `src/app/pages/pomodoro/services/pomodoro-native.service.ts` | New | Facade for Live Activity, foreground service, local notifications. |
| `src/app/pages/pomodoro/pomodoro.page.ts` | Modified | React to notification tap / app resume. |
| `android/app/src/main/AndroidManifest.xml` | Modified | Foreground service permissions + service declaration. |
| `ios/App/App/Info.plist` | Modified | `NSSupportsLiveActivities` entitlement. |
| `ios/` | New target | Widget Extension for Live Activity SwiftUI layout. |
| `capacitor.config.ts` | Modified | Plugin configuration entries. |
| `package.json` | Modified | Three new Capacitor plugin dependencies. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Widget Extension build complexity (Xcode-only, manual setup) | Med | Document step-by-step setup; re-apply after `npx cap update ios`. |
| `capacitor-live-activity` plugin abandonment | Low | MIT-licensed, small API surface (~10 methods), easily forkable. |
| JS timer drift on Android despite foreground service | Med | Compute remaining time from wall-clock `startedAt` on each tick, not decrement. |
| Android 14+ users dismiss foreground notification | Med | Timer survives dismissal; sync from wall-clock on resume; re-create notification on state change. |
| iOS Live Activities require physical device for testing | High | Schedule dedicated physical-device test session; use manual Xcode widget preview for UI layout. |
| App Store review questions Live Activity entitlement | Low | Prepare justification: productivity timer use case is valid and well-documented by Apple. |

## Rollback Plan

1. Revert `package.json` and run `npm install` to remove plugins.
2. Remove native service and revert `PomodoroStore` to pre-wall-clock `setInterval` logic.
3. Restore original `AndroidManifest.xml`, `Info.plist`, and `capacitor.config.ts` from version control.
4. Delete Widget Extension target from Xcode.
5. Run `npx cap sync` to clean native projects.

## Dependencies

- `capacitor-live-activity` ^8.2.0
- `@capawesome-team/capacitor-android-foreground-service` ^8.1.0
- `@capacitor/local-notifications` ^8.2.0

## Success Criteria

- [ ] iOS: Live Activity appears in Dynamic Island on timer start, shows accurate countdown, and dismisses on complete.
- [ ] Android: Foreground notification appears on timer start, updates remaining time, and dismisses on complete.
- [ ] Both: Local notification fires at session end if the app is backgrounded.
- [ ] Timer recovers correct remaining time after app backgrounding (within 2 s tolerance).
- [ ] No regression in existing Pomodoro UI (start/pause/reset/skip).
- [ ] All changes live in a dedicated git branch; `main` remains untouched until merge.
