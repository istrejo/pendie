# Pomodoro Native Status Specification

## Purpose

Platform-native timer visibility: iOS Dynamic Island via Live Activities. Android has no native foreground notification support for this feature.

## Requirements

### Requirement: iOS Live Activity

The system MUST display a Live Activity in the iOS Dynamic Island and Lock Screen when a Pomodoro timer session is running.

The Live Activity MUST show the session type (focus, short break, long break) and a countdown timer that auto-decrements without JS intervention.

The system MUST start the Live Activity when the timer starts, update it on pause/resume, and end it on session completion or reset.

#### Scenario: Timer start shows Live Activity

- GIVEN the user is on iOS 16.2+ with Live Activities enabled
- WHEN the user starts a 25-minute focus session
- THEN a Live Activity appears in the Dynamic Island showing "Focus — 25:00"
- AND the countdown auto-decrements via `Text(timerInterval:)` without JS updates

#### Scenario: Timer pause updates Live Activity

- GIVEN a Live Activity is active showing a running countdown
- WHEN the user pauses the timer
- THEN the Live Activity updates to show the paused remaining time and a "Paused" indicator

#### Scenario: Session complete ends Live Activity

- GIVEN a Live Activity is active and the timer reaches zero
- WHEN the session completes
- THEN the Live Activity is ended and removed from the Dynamic Island

#### Scenario: Live Activity unavailable

- GIVEN the device runs iOS < 16.2 or Live Activities are disabled
- WHEN the user starts a timer
- THEN the timer starts normally without a Live Activity
- AND no error is shown to the user

### Requirement: Native Bridge Contract

The `PomodoroNativeService` MUST expose a platform-agnostic API that the `PomodoroStore` calls on timer lifecycle events.

| Store Event | Native Service Call | Data Passed |
|---|---|---|
| `startTimer()` | `startNativeSession(type, endTimestamp)` | `sessionType: string`, `endTimestamp: number` (epoch ms) |
| `pauseTimer()` | `pauseNativeSession(remainingSeconds)` | `remainingSeconds: number` |
| `resumeTimer()` | `resumeNativeSession(type, newEndTimestamp)` | `sessionType: string`, `newEndTimestamp: number` |
| `resetTimer()` | `endNativeSession()` | none |
| Session complete | `endNativeSession()` | none |

The service MUST detect the current platform at initialization and route calls to the correct plugin.

The service MUST gracefully no-op on unsupported platforms (Android, web browser).

#### Scenario: Platform detection routes correctly

- GIVEN the app runs on iOS
- WHEN `startNativeSession()` is called
- THEN only the Live Activity plugin is invoked

#### Scenario: Android no-op

- GIVEN the app runs on Android
- WHEN any native service method is called
- THEN the call returns immediately without error

#### Scenario: Web browser no-op

- GIVEN the app runs in a web browser (not Capacitor native)
- WHEN any native service method is called
- THEN the call returns immediately without error

### Requirement: Error Handling

The system MUST NOT crash or block timer operation if any native plugin fails to initialize or execute.

All native plugin errors MUST be caught and logged to console; the JS timer MUST continue operating independently.

#### Scenario: Plugin initialization failure

- GIVEN a native plugin throws during initialization
- WHEN the app loads
- THEN the error is logged and the timer operates without native status display

#### Scenario: Live Activity start failure

- GIVEN the Live Activity plugin returns an error on `startActivity()`
- WHEN the user starts a timer
- THEN the timer starts normally in the UI
- AND the error is logged to console

### Requirement: Platform Configuration

The system MUST configure native project files for plugin support.

| Platform | File | Change |
|---|---|---|
| iOS | `Info.plist` | Add `NSSupportsLiveActivities: true` |
| iOS | Xcode project | Add Widget Extension target for Live Activity UI |

#### Scenario: iOS entitlement present

- GIVEN the app is built for iOS
- WHEN the build is submitted to App Store
- THEN `NSSupportsLiveActivities` is present in Info.plist

## Pending Device Checks

Not yet verified; each needs a local SDK or a physical device.

- [ ] Run `npx cap sync android` and build the Android project to confirm the manifest and service declarations compile.
- [ ] Build the iOS Widget Extension and validate the Live Activity on an iOS 16.2+ device. See [iOS widget setup](../ios-widget-setup.md).
- [ ] Verify end to end: start → background → resume shows the correct remaining time, and the session-end local notification fires.
