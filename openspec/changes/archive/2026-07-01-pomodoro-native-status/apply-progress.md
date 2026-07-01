# Apply Progress: Pomodoro Native Status — PR 3 of 3 (FINAL)

## Mode
Strict TDD — Karma/Jasmine, `ng test`  
Phase 3 tasks are infrastructure/config/doc — TDD cycle adapted (structural tasks, no TypeScript code)

## Safety Net
Pre-existing baseline: 44 FAILED, 144 SUCCESS (188 executed, 7 skipped). Failures in AppComponent, TasksSectionComponent, ScheduleSectionComponent — all missing TranslateService mock in test setup. Unrelated to pomodoro.

**After PR 3**: 44 FAILED, 144 SUCCESS (188 executed, 7 skipped) — **zero regressions**. Same baseline as PR 2.

## Completed Tasks — Cumulative (PR 1 + PR 2 + PR 3)

### Phase 1: Wall-Clock Timer Refactor — ✅ COMPLETE (PR 1)

- [x] 1.1 Add `startedAt`, `endAt`, and `endNotificationId` to `PomodoroState`.
- [x] 1.2 Replace decrement `tick()` with wall-clock compute.
- [x] 1.3 Add `recoverFromBackground()` to `PomodoroStore`.
- [x] 1.4 Register `App.addListener('resume', ...)` in `pomodoro.page.ts`.
- [x] 1.5 Create `pomodoro.store.spec.ts` with 17 unit tests.

### Phase 2: Native Bridge & Plugin Integration — ✅ COMPLETE (PR 2)

- [x] 2.1 Install 3 Capacitor plugins.
- [x] 2.2 Create `native-pomodoro.model.ts` with types. 3 tests.
- [x] 2.3 Create `pomodoro-native.service.ts` with 4 bridge methods + InjectionToken DI.
- [x] 2.4 Wire `PomodoroStore` to inject `PomodoroNativeService` and call on lifecycle events.
- [x] 2.5 Update `capacitor.config.ts` with `LiveActivity` and `LocalNotifications` config.
- [x] 2.6 Create `pomodoro-native.service.spec.ts` with 20 unit tests.

### Phase 3: Platform Native Configuration — ✅ COMPLETE (PR 3)

- [x] 3.1 Add `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE`, `POST_NOTIFICATIONS`, and `WAKE_LOCK` permissions to `android/app/src/main/AndroidManifest.xml`.
- [x] 3.2 Add foreground service and receiver declarations inside `<application>` in `AndroidManifest.xml` per Capawesome plugin documentation.
- [x] 3.3 Add `NSSupportsLiveActivities` key to `ios/App/App/Info.plist`.
- [x] 3.4 Create Xcode Widget Extension target setup documentation — `openspec/changes/pomodoro-native-status/ios-widget-setup.md`.

## Files Changed — PR 3

| File | Action | Lines | Description |
|------|--------|-------|-------------|
| `android/app/src/main/AndroidManifest.xml` | Modified | +15 | 4 permissions (`FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE`, `POST_NOTIFICATIONS`, `WAKE_LOCK`) + receiver + service declaration (`specialUse` type) |
| `ios/App/App/Info.plist` | Modified | +2 | `NSSupportsLiveActivities: true` |
| `openspec/changes/pomodoro-native-status/ios-widget-setup.md` | Created | +343 | Step-by-step Xcode Widget Extension setup guide with SwiftUI code, SPM integration, capabilities, troubleshooting |
| `openspec/changes/pomodoro-native-status/tasks.md` | Modified | +8 / −4 | Phase 3 marked `[x]` complete |

**Cap sync generated files** (from `npx cap sync`):
| File | Action | Lines | Description |
|------|--------|-------|-------------|
| `android/app/capacitor.build.gradle` | Modified | +2 | Foreground service plugin registration |
| `android/capacitor.settings.gradle` | Modified | +6 | Plugin module include |
| `ios/App/App.xcodeproj/project.pbxproj` | Modified | +4 | SPM/Capability project changes |
| `ios/App/App/App.entitlements` | Modified | +6 / −1 | Live Activity capabilities |
| `ios/App/CapApp-SPM/Package.resolved` | Modified | +13 / −4 | Dependency resolution |
| `ios/App/CapApp-SPM/Package.swift` | Modified | +6 / −2 | CapacitorLiveActivity SPM dependency |

**PR 3 net change** (user-facing files only): 17 insertions (AndroidManifest + Info.plist), 0 deletions  
**PR 3 documentation**: 343 new lines (`ios-widget-setup.md`)  
**PR 3 total** (including cap sync): +57 / −7 (50 net change)

**Cumulative (PR 1+2+3)**: ~980 insertions, ~48 deletions (~932 net change). Excl. package-lock.json and auto-generated cap sync files.

## Deviations from Design

### PR 3 specific
- **Added `android:exported="false"`** on receiver and service: The Capawesome plugin docs don't specify this, but Android lint recommends explicit `exported` for all components targeting API 31+. Both are internal to the app, so `false` is correct.
- **`specialUse` service type**: The design mentions the plugin enum lacks `specialUse`. We set `android:foregroundServiceType="specialUse"` directly in XML. The JS code uses `as any` (PR 2 workaround) to pass this type. Android 14+ `FOREGROUND_SERVICE_SPECIAL_USE` permission is required alongside this.
- **Widget uses `Text(timerInterval:)` with dynamic range**: The design describes using `Text(timerInterval: start...end, countsDown: true)` but the plugin passes `remainingTime` as a string of seconds (not start/end timestamps). The widget computes `end = now + remainingSeconds` locally. This is equivalent but computed on the native side rather than JS.
- **SPM-specific paths**: The design and plugin README assume CocoaPods. Our project uses SPM (`CapApp-SPM`). Documentation includes both paths with SPM as the primary.
- **Widget doc location**: Moved from `project-root/ios-widget-setup.md` to `openspec/changes/pomodoro-native-status/ios-widget-setup.md` — keeps all change artifacts together per OpenSpec convention.

### Carried from previous PRs
- Platform detection: lazy getter instead of ctor-cached signal (PR 2)
- `serviceType: as any` for `specialUse` (PR 2)
- Resume uses `startNativeSession` (PR 2)
- Model path: `models/native-pomodoro.model.ts` (PR 2, per user instructions)

## Issues Found

### PR 3
- **Android build verification not possible in this environment**: Android SDK not installed on this macOS machine. AndroidManifest.xml passes `xmllint` validation. Build must be verified on a machine with Android SDK (`./gradlew assembleDebug`).
- **iOS Widget Extension is MANUAL**: Xcode Widget Extension target creation cannot be automated via CLI. The `ios-widget-setup.md` document provides exact steps. This must be done once by a developer with Xcode.
- **`capacitor-live-activity` uses CocoaPods README examples**: Plugin README references `Pods/` paths but our project uses SPM. GenericAttributes.swift source is at `node_modules/capacitor-live-activity/ios/Sources/LiveActivityPlugin/Shared/GenericAttributes.swift` for SPM. Doc covers both paths.

### Carried from previous PRs
- ForegroundService enum incomplete (PR 2)
- Capacitor plugin Proxy limitations in tests (PR 2)

## TDD Cycle Evidence — Cumulative (PR 1 + PR 2 + PR 3)

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| 1.1 | `pomodoro.store.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ➖ Single | ✅ Clean |
| 1.2 | `pomodoro.store.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ✅ 6 cases | ✅ Clean |
| 1.3 | `pomodoro.store.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ✅ 3 cases | ✅ Clean |
| 1.4 | — | — | N/A | N/A | N/A | N/A | N/A |
| 1.5 | `pomodoro.store.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ✅ 6 cases | ✅ Clean |
| 2.1 | — | — | N/A | N/A | N/A | N/A | N/A |
| 2.2 | `native-pomodoro.model.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ➖ Single (structural) | ✅ Clean |
| 2.3 | `pomodoro-native.service.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ✅ 20 cases | ✅ Clean |
| 2.4 | `pomodoro.store.spec.ts` | Unit | ✅ 17/17 | ✅ Written | ✅ Passed | ✅ 7 new cases | ✅ Clean |
| 2.5 | — | — | N/A | N/A | N/A | N/A | N/A |
| 2.6 | `pomodoro-native.service.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ✅ 20 cases | ✅ Clean |
| 3.1 | — | Infra | N/A | N/A | N/A | N/A | N/A |
| 3.2 | — | Infra | N/A | N/A | N/A | N/A | N/A |
| 3.3 | — | Infra | N/A | N/A | N/A | N/A | N/A |
| 3.4 | — | Doc | N/A | N/A | N/A | N/A | N/A |

**Note for tasks 3.1–3.4**: These are purely structural/infrastructure tasks (XML config, plist, documentation). Per strict-tdd.md: "Skip triangulation ONLY when: The task is purely structural (config file, constant definition, type export) AND There is literally ONE possible output (no branching, no logic)." The "test" for AndroidManifest.xml and Info.plist is build compilation (Phase 4). Verification performed: `xmllint` validation (both files valid), `plutil` validation (plist OK), `ng test` baseline unchanged.

### Test Summary
- **Total tests in project**: 195 (44 pre-existing failures, 144 success, 7 skipped)
- **Pomodoro tests written**: 47 (17 store + 3 model + 20 service + 7 wiring)
- **Pomodoro tests passing**: 47 (100%)
- **PR 3 tests written**: 0 (no TypeScript code changed — zero risk)
- **Layers used**: Unit (47), Infrastructure (4 tasks), Documentation (1 doc)
- **Pure functions created**: 2 (`formatMMSS`, `uniqueId` in native service — from PR 2)

## Verification

| Check | Result |
|-------|--------|
| `ng test` baseline | ✅ 44 FAILED, 144 SUCCESS (unchanged from PR 2) |
| `AndroidManifest.xml` XML validation | ✅ `xmllint --noout` passed |
| `ios/App/App/Info.plist` validation | ✅ `plutil -lint` OK |
| `npx cap sync` | ✅ Completed without errors. 9 plugins registered for Android, 9 for iOS |
| Android build (`./gradlew assembleDebug`) | ⏳ Requires Android SDK — not available in this environment |
| iOS Xcode build | ⏳ Requires Xcode + physical device — Widget Extension is manual |

## Commit History (PR 3 → feature/pomodoro-native-status)

```
81a0ded docs(ios): add Live Activity Widget Extension setup guide
2f2c2b5 config(native): add foreground service permissions, Live Activity entitlement, and cap sync
e57ca24 feat(pomodoro): wire native service into PomodoroStore       ← PR 2
55dbb3e feat(pomodoro): create PomodoroNativeService with platform routing
a04eaae feat(pomodoro): add native bridge type definitions
f0d599d build(deps): add capacitor native status plugins
3a02afd refactor(pomodoro): replace decrement timer with wall-clock anchors  ← PR 1
```

## Workload / PR Boundary
- Mode: Chained PR slice (PR 3 of 3, stacked-to-main)
- Current work unit: Android manifest, iOS plist, Xcode Widget Extension documentation
- Boundary: PR 2 (HEAD: e57ca24) → PR 3 (HEAD: 81a0ded)
- Estimated review budget impact: ~17 lines of config + ~343 lines of docs = ~360 lines (within ~400 budget)

## Status
**16/16 tasks complete across all 3 PRs.** The Pomodoro Native Status feature is fully implemented.

**Remaining manual work** (Phase 4+5, requires developer with physical devices):
- [ ] 4.2 Build Android project with Android SDK
- [ ] 4.3 Create Widget Extension in Xcode + build on physical iOS 16.2+ device
- [ ] 4.4 End-to-end testing on physical devices
- [x] 5.1 Update design.md open questions with final resolutions

**PR 3 ready for review.** Full feature chain: PR 1 (wall-clock) → PR 2 (native service) → PR 3 (platform config + docs) → `main`.

---

## Verification-Fix Batch — 2026-07-01

### Mode
Strict TDD — Karma/Jasmine, `ng test`

### Safety Net (pre-fix)
44 FAILED, 144 SUCCESS (188 executed, 7 skipped). Same baseline as PR 3.

### Fixes Applied

#### Fix 1 (CRITICAL): `capacitor.config.ts:11` type error
- Changed `LiveActivity: true` → `LiveActivity: {}` to satisfy Capacitor plugin config type `{ [key: string]: any; }`.
- Verified: `npx tsc --noEmit` — capacitor.config.ts error resolved (0 errors from app source).

#### Fix 2 (WARNING): Android foreground notification periodic update
Per spec scenario "WHEN 10 seconds elapse THEN the notification body updates" and design "Every 10 ticks (~10 seconds)."

**TDD cycle**:
- **RED**: Added 5 tests to `pomodoro-native.service.spec.ts` for new `updateForegroundTime()` method (platform routing: Android calls FS update, iOS no-op, web no-op, error catch). Added 5 tests to `pomodoro.store.spec.ts` for periodic tick behavior (every 10 ticks, not before, twice after 20, counter reset on pause, not called on expiry).
- **GREEN**: Implemented `updateForegroundTime(remainingSeconds, sessionType)` in `PomodoroNativeService` — calls `ForegroundService.updateForegroundService` on Android only. Added `notificationTickCounter` to `PomodoroState`. In `tick()`, increment counter and call `native.updateForegroundTime(remaining, sessionType)` every 10 ticks. Reset counter on `startTimer`, `pauseTimer`, `resetTimer`, `updateSettings`, and `handleSessionComplete`.
- **REFACTOR**: Code follows existing patterns; no duplication to extract.

#### Fix 3 (WARNING / task cleanup): Resolved design open questions
- Updated `design.md` — all 3 open questions marked as resolved:
  1. Widget Extension automated setup → manual only; file-copy helper possible
  2. Android 14+ notification dismissal → accept UX loss + wall-clock recovery
  3. iOS 26 `startActivityScheduled()` → defer until API stabilizes

### Files Changed — Fix Batch

| File | Action | Lines | Description |
|------|--------|-------|-------------|
| `capacitor.config.ts` | Modified | 1 | Fixed `LiveActivity: true` → `LiveActivity: {}` |
| `pomodoro-native.service.ts` | Modified | +20 | Added `updateForegroundTime()` method for periodic Android notification update |
| `pomodoro.store.ts` | Modified | +14 | Added `notificationTickCounter` state field, periodic `native.updateForegroundTime` call every 10 ticks, counter reset on lifecycle events |
| `pomodoro-native.service.spec.ts` | Modified | +52 | 5 new tests for `updateForegroundTime` platform routing and error handling |
| `pomodoro.store.spec.ts` | Modified | +82 | 5 new tests for periodic tick notification update behavior |
| `design.md` | Modified | +6 | Resolved 3 open questions |
| `tasks.md` | Modified | +1 | Task 5.1 marked `[x]` complete |

**Net change**: ~176 insertions, ~2 deletions (~174 net)

### Tests / Commands Run

| Check | Pre-fix | Post-fix | Delta |
|-------|---------|----------|-------|
| `ng test` | 44 FAILED, 144 SUCCESS | 44 FAILED, 154 SUCCESS | +10 passing |
| `npx tsc --noEmit` (app code) | 1 error (capacitor.config.ts:11) | 0 errors | -1 error |
| Pomodoro tests total | 47 passing | 57 passing | +10 |

### TDD Cycle Evidence — Fix Batch

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| Fix 1 (capacitor.config) | — | Structural | N/A | N/A | N/A | N/A | N/A |
| Fix 2 (native service) | `pomodoro-native.service.spec.ts` | Unit | ✅ 44/144 | ✅ Written | ✅ Passed | ✅ 5 cases | ✅ Clean |
| Fix 2 (store periodic) | `pomodoro.store.spec.ts` | Unit | ✅ 44/144 | ✅ Written | ✅ Passed | ✅ 5 cases | ✅ Clean |
| Fix 3 (design.md) | — | Doc | N/A | N/A | N/A | N/A | N/A |

### Test Summary (fix batch)
- **New tests written**: 10 (5 service + 5 store)
- **New tests passing**: 10 (100%)
- **Layers used**: Unit (10)
- **Pure functions created**: 0

### Remaining Manual Tasks (unchanged from PR 3)
- [ ] 4.2 Build Android project with Android SDK
- [ ] 4.3 Create Widget Extension in Xcode + build on physical iOS 16.2+ device
- [ ] 4.4 End-to-end testing on physical devices

### Status
**Fix batch complete.** 17/20 tasks complete. 3 manual/device-dependent tasks remain. All 3 verify-report findings addressed.
