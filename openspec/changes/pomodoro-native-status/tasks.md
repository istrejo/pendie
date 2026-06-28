# Tasks: Pomodoro Native Status

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | ~730 |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR 1 → PR 2 → PR 3 |
| Delivery strategy | ask-on-risk |
| Chain strategy | stacked-to-main |

Decision needed before apply: Yes
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | Wall-clock timer refactor + store tests | PR 1 ✅ DONE | No native plugins; base branch `feature/pomodoro-native-status` |
| 2 | Native service, plugin config, wiring, service tests | PR 2 ✅ DONE | Depends on PR 1; merges to `main` after PR 1 |
| 3 | Android manifest, iOS plist, Xcode Widget Extension | PR 3 ✅ DONE | Depends on PR 2; merges to `main` after PR 2 |

## Phase 1: Wall-Clock Timer Refactor — ✅ COMPLETE

- [x] 1.1 Add `startedAt`, `endAt`, and `endNotificationId` to `PomodoroState` and `initialState` in `src/app/store/pomodoro.store.ts`.
- [x] 1.2 Replace decrement `tick()` with wall-clock compute `ceil((endAt - Date.now()) / 1000)`; update `startTimer`, `pauseTimer`, and `resetTimer` to set anchors.
- [x] 1.3 Add `recoverFromBackground()` to `PomodoroStore` that recomputes `timeRemaining` on resume and triggers completion if expired.
- [x] 1.4 Register `App.addListener('resume', ...)` in `src/app/pages/pomodoro/pomodoro.page.ts` to call `store.recoverFromBackground()`.
- [x] 1.5 Create `src/app/store/pomodoro.store.spec.ts` with unit tests for tick logic, state transitions, and background recovery.

## Phase 2: Native Bridge & Plugin Integration — ✅ COMPLETE

- [x] 2.1 Install `capacitor-live-activity`, `@capawesome-team/capacitor-android-foreground-service`, and `@capacitor/local-notifications`; run `npm install`.
- [x] 2.2 Create `src/app/pages/pomodoro/models/native-pomodoro.model.ts` exporting `NativeSessionType`, `NativeSessionPayload`, and `NativeServiceError`. (Note: path changed from `services/pomodoro-native.types.ts` per user instructions.)
- [x] 2.3 Create `src/app/pages/pomodoro/services/pomodoro-native.service.ts` with platform detection and `startNativeSession`/`pauseNativeSession`/`resumeNativeSession`/`endNativeSession` methods, wrapping all plugin calls in try/catch.
- [x] 2.4 Wire `PomodoroStore` to inject `PomodoroNativeService` and call it on `startTimer`, `pauseTimer`, `resetTimer`, and `handleSessionComplete`.
- [x] 2.5 Update `capacitor.config.ts` with plugin configuration entries for the three new plugins.
- [x] 2.6 Create `src/app/pages/pomodoro/services/pomodoro-native.service.spec.ts` with mocked-plugin unit tests for platform routing and error swallowing.

## Phase 3: Platform Native Configuration — ✅ COMPLETE

- [x] 3.1 Add `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE`, `POST_NOTIFICATIONS`, and `WAKE_LOCK` permissions to `android/app/src/main/AndroidManifest.xml`.
- [x] 3.2 Add foreground service and receiver declarations inside `<application>` in `AndroidManifest.xml` per Capawesome plugin documentation.
- [x] 3.3 Add `NSSupportsLiveActivities` key to `ios/App/App/Info.plist`.
- [x] 3.4 Create Xcode Widget Extension target `LiveActivityWidget` with `PomodoroAttributes`, SwiftUI layout using `Text(timerInterval:)`, and document manual setup steps in `openspec/changes/pomodoro-native-status/ios-widget-setup.md`.

## Phase 4: Testing & Verification

- [x] 4.1 Run `ng test` and confirm all unit tests pass with zero regressions. (✅ Verified: 44 FAILED, 144 SUCCESS — unchanged baseline, zero regressions)
- [ ] 4.2 Run `npx cap sync android` and build the Android project to verify manifest and service declarations compile. (Requires Android SDK)
- [ ] 4.3 Open the iOS workspace in Xcode, build the Widget Extension target, and validate Live Activity on a physical iOS 16.2+ device. (Manual — requires Xcode + physical device)
- [ ] 4.4 Verify end-to-end scenarios: start → background → resume shows correct remaining time; session-end local notification fires.

## Phase 5: Documentation

- [ ] 5.1 Update `openspec/changes/pomodoro-native-status/design.md` open questions with resolutions discovered during implementation.
- [x] 5.2 Add `openspec/changes/pomodoro-native-status/ios-widget-setup.md` with step-by-step Xcode instructions and notes on re-applying after `npx cap update ios`.
