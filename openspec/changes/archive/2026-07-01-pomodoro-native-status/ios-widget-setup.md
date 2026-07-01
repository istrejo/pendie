# iOS Live Activity Widget Extension Setup

This document provides step-by-step instructions for adding a Live Activity Widget Extension to the pendie iOS project. This is a **manual** Xcode step that cannot be automated via CLI.

> **Prerequisites**: 
> - Xcode 15+
> - Physical iOS 16.2+ device (Live Activities do not work in Simulator)
> - `capacitor-live-activity` npm package already installed (via PR 2)
> - `NSSupportsLiveActivities: true` already added to `ios/App/App/Info.plist` (via PR 3)

## 1. Add Widget Extension in Xcode

1. Open the iOS workspace in Xcode:
   ```bash
   open ios/App/App.xcworkspace
   ```

2. In Xcode, go to **File → New → Target…** (or click the project in the Navigator sidebar, then the **+** button at the bottom of the target list).

3. Select **Widget Extension** from the template list and click **Next**.

4. Configure the new target:
   - **Product Name**: `LiveActivityWidget`
   - **Team**: (select your development team)
   - **Organization Identifier**: `com.istrejo.pendie`
   - **Language**: Swift
   - ✅ Check **Include Live Activity**
   - ❌ Uncheck **Include Configuration App Intent** (not needed)

5. Click **Finish**. If prompted to **Activate** the scheme, choose **Activate**.

6. Delete the auto-generated files you won't need:
   - `LiveActivityWidgetBundle.swift` (if separate from main widget file)
   - `AppIntent.swift` (if generated; the "Include Configuration App Intent" checkbox may still create this — delete it)
   - All example code in `LiveActivityWidget.swift` will be replaced.

## 2. Add GenericAttributes.swift to the Widget Target

The `capacitor-live-activity` plugin uses a shared `GenericAttributes` struct to pass data from JavaScript to Swift. This file must be available to the widget extension.

### For SPM (Swift Package Manager) projects:

The pendie project uses SPM (`ios/App/CapApp-SPM/`). The `GenericAttributes.swift` lives in the CapacitorLiveActivity package bundle, but it is **not automatically visible** to a separate Widget Extension target.

**Option A — Copy the file (recommended, simpler):**

1. In Xcode File Navigator, right-click the `LiveActivityWidget` group.
2. Choose **Add Files to "App"…**
3. Navigate to:
   ```
   node_modules/capacitor-live-activity/ios/Sources/LiveActivityPlugin/Shared/
   ```
4. Select `GenericAttributes.swift`.
5. ✅ Check **Copy items if needed**.
6. Under "Add to targets", ensure **only** `LiveActivityWidget` is checked.
7. Click **Add**.

**Option B — Add CapacitorLiveActivity as SPM dependency to the Widget Extension:**

1. Select the **LiveActivityWidget** target in Xcode.
2. Go to **Build Phases → Link Binary With Libraries**.
3. Click **+** and add `CapacitorLiveActivity` from the workspace.
4. In your widget code, add: `import CapacitorLiveActivity`
5. Remove the copied `GenericAttributes.swift` file if you added it via Option A (to avoid duplicate symbols).

**Recommendation**: Use Option A for simplicity. The `GenericAttributes.swift` file is only 18 lines and purely structural. Option B is more "correct" for SPM but adds build phase complexity. Either works.

### CocoaPods projects:

If the project were using CocoaPods, the steps would differ:
1. Open Xcode File Navigator → expand **Pods → CapacitorLiveActivity → Shared**.
2. Drag `GenericAttributes.swift` into the `LiveActivityWidget` group.
3. Ensure **Copy items if needed** is checked and only `LiveActivityWidget` is selected in target membership.

## 3. Replace Widget Code

Replace the entire contents of `LiveActivityWidget.swift` (in the `LiveActivityWidget` group) with the code below:

```swift
import ActivityKit
import WidgetKit
import SwiftUI

// MARK: - Live Activity Widget

struct LiveActivityWidgetLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: GenericAttributes.self) { context in
            // Lock Screen / StandBy UI
            pomodoroLockScreenView(context: context)
        } dynamicIsland: { context in
            DynamicIsland {
                // Expanded — shown when long-pressed or in Dynamic Island expanded state
                DynamicIslandExpandedRegion(.leading) {
                    HStack {
                        Image(systemName: sessionIcon(for: context.attributes.staticValues["sessionType"] ?? ""))
                            .foregroundColor(sessionColor(for: context.attributes.staticValues["sessionType"] ?? ""))
                        Text(sessionLabel(for: context.attributes.staticValues["sessionType"] ?? ""))
                            .font(.caption)
                            .fontWeight(.medium)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if context.state.values["isPaused"] == "1" {
                        Label("Paused", systemImage: "pause.circle.fill")
                            .font(.caption)
                            .foregroundColor(.orange)
                    } else {
                        Text(timerInterval: timerRange(context: context), countsDown: true)
                            .font(.title2)
                            .fontWeight(.bold)
                            .monospacedDigit()
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    if context.state.values["isPaused"] == "1" {
                        Text("Paused — \(context.state.values["remainingTime"] ?? "--:--")")
                            .font(.caption2)
                            .foregroundColor(.secondary)
                    }
                }
            } compactLeading: {
                // Compact — leading side when two apps share the Dynamic Island
                Image(systemName: sessionIcon(for: context.attributes.staticValues["sessionType"] ?? ""))
                    .foregroundColor(sessionColor(for: context.attributes.staticValues["sessionType"] ?? ""))
            } compactTrailing: {
                // Compact — trailing side
                if context.state.values["isPaused"] == "1" {
                    Image(systemName: "pause.circle.fill")
                        .font(.caption)
                } else {
                    Text(timerInterval: timerRange(context: context), countsDown: true)
                        .font(.caption2)
                        .monospacedDigit()
                        .frame(maxWidth: 50)
                }
            } minimal: {
                // Minimal — shown when multiple Live Activities are active
                Image(systemName: sessionIcon(for: context.attributes.staticValues["sessionType"] ?? ""))
                    .foregroundColor(sessionColor(for: context.attributes.staticValues["sessionType"] ?? ""))
            }
        }
    }

    // MARK: - Lock Screen View

    @ViewBuilder
    private func pomodoroLockScreenView(context: ActivityViewContext<GenericAttributes>) -> some View {
        VStack(spacing: 8) {
            HStack {
                Image(systemName: sessionIcon(for: context.attributes.staticValues["sessionType"] ?? ""))
                    .foregroundColor(sessionColor(for: context.attributes.staticValues["sessionType"] ?? ""))
                Text(sessionLabel(for: context.attributes.staticValues["sessionType"] ?? ""))
                    .font(.headline)
                Spacer()
                if context.state.values["isPaused"] == "1" {
                    Label("Paused", systemImage: "pause.circle.fill")
                        .font(.caption)
                        .foregroundColor(.orange)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(.orange.opacity(0.15))
                        .clipShape(Capsule())
                }
            }

            Text(timerInterval: timerRange(context: context), countsDown: true)
                .font(.system(size: 36, weight: .bold, design: .monospaced))
                .multilineTextAlignment(.center)
        }
        .padding()
        .activityBackgroundTint(.black.opacity(0.3))
        .activitySystemActionForegroundColor(.white)
    }

    // MARK: - Helpers

    /// Compute the timer interval from plugin-provided values.
    /// `remainingTime` is seconds, stored as string. Start = now, End = now + remaining.
    private func timerRange(context: ActivityViewContext<GenericAttributes>) -> ClosedRange<Date> {
        let remainingSeconds = Double(context.state.values["remainingTime"] ?? "0") ?? 0
        let now = Date()
        let end = now.addingTimeInterval(remainingSeconds)
        return now...end
    }

    private func sessionIcon(for sessionType: String) -> String {
        switch sessionType {
        case "shortBreak", "longBreak": return "cup.and.saucer.fill"
        default: return "brain.head.profile"
        }
    }

    private func sessionLabel(for sessionType: String) -> String {
        switch sessionType {
        case "shortBreak": return "Short Break"
        case "longBreak": return "Long Break"
        default: return "Focus"
        }
    }

    private func sessionColor(for sessionType: String) -> Color {
        switch sessionType {
        case "shortBreak": return .green
        case "longBreak": return .blue
        default: return .orange
        }
    }
}
```

### Key details about the widget:

- **`GenericAttributes.self`** — the ActivityConfiguration type must match the struct used by `capacitor-live-activity`. This is the shared type from `GenericAttributes.swift`.
- **`context.state.values["remainingTime"]`** — the JavaScript code sets `contentState.remainingTime` as a string of seconds (e.g., `"1500"` for 25 minutes). The widget parses it and creates a `Date...Date` range for `Text(timerInterval:countsDown:)`.
- **`context.state.values["isPaused"]`** — `"1"` or `"0"`. When paused, the auto-countdown is hidden and a "Paused" badge is shown.
- **`context.attributes.staticValues["sessionType"]`** — one of `"focus"`, `"shortBreak"`, `"longBreak"`. Used to pick icon, label, and color.
- **`Text(timerInterval:countsDown:)`** — iOS-native countdown. The system handles the ticking; no JavaScript intervention needed. This is the recommended approach for timer-based Live Activities.

## 4. Add Required Capabilities

### Main App Target (`App`)

Go to **App** target → **Signing & Capabilities** tab → **+ Capability** and add:

| Capability | Reason |
|-----------|--------|
| **Push Notifications** | Required by ActivityKit even for local Live Activities. Without this, `startActivity()` fails silently. |
| **Live Activities** | This is new in Xcode 15. Look for it under Capabilities. If not visible, ensure deployment target is iOS 16.2+. |
| **Background Modes** → **Background fetch** | Ensures Live Activity push-to-start tokens and background updates work. |

### Widget Extension Target (`LiveActivityWidget`)

Verify that **Push Notifications** capability is auto-inherited from the main target. If not, add it to the Widget Extension target as well.

## 5. Verify Info.plist

The main app's `Info.plist` must include `NSSupportsLiveActivities: YES`. This was already added in PR 3 at:

```
ios/App/App/Info.plist
```

The entry should read:
```xml
<key>NSSupportsLiveActivities</key>
<true/>
```

## 6. Build & Validate

1. Select a **physical iOS device** (iPhone with iOS 16.2+) as the build target. Simulator does not support Live Activities.

2. Clean build folder: **Product → Clean Build Folder** (⇧⌘K)

3. Build the **LiveActivityWidget** scheme: select the `LiveActivityWidget` scheme from the scheme selector, then **Product → Build** (⌘B).

4. Build the **App** scheme: switch back to the `App` scheme and build again (⌘B).

5. Install on device and test:
   - Start a pomodoro timer in the app
   - Background the app (swipe up or press home)
   - Verify the Live Activity appears in the Dynamic Island and Lock Screen
   - Verify the countdown auto-decrements (no JS ticks needed)
   - Pause the timer and verify "Paused" appears in the widget
   - End the timer and verify the Live Activity is dismissed

## 7. Known Issues & Troubleshooting

### "Live Activity didn't appear"

- Ensure the device is iOS 16.2+. Check: Settings → General → About → iOS Version.
- Ensure the Widget Extension compiled and is included in the build. Go to **App** target → **General** → **Frameworks, Libraries, and Embedded Content** → verify `LiveActivityWidget.appex` is listed and set to **Embed & Sign**.
- Check if another Live Activity is already active. iOS limits simultaneous Live Activities.
- Ensure `NSSupportsLiveActivities` is `YES` in Info.plist.
- Ensure **Push Notifications** capability is enabled on the App target (required by ActivityKit even without remote push).
- Open Console.app on macOS, filter by the app's bundle ID, and look for `ActivityKit` errors.

### "Cannot find GenericAttributes in scope"

- The `GenericAttributes.swift` file was not added to the Widget Extension target. Repeat Step 2, Option A.
- Or the CapacitorLiveActivity SPM dependency is not linked. Repeat Step 2, Option B.

### "Text(timerInterval:) not available"

- This API requires iOS 16+. Set the Widget Extension deployment target to iOS 16.0+ in the target's **General** tab under **Minimum Deployments**.

## 8. Re-applying After `npx cap update ios`

The `npx cap update ios` command regenerates the Capacitor iOS platform files and may reset custom Xcode project settings. After running it:

1. The **LiveActivityWidget** target should survive (Xcode project file changes are additive — Capacitor doesn't delete custom targets).
2. If the Widget Extension is missing, repeat **Step 1** to re-add it.
3. Verify `GenericAttributes.swift` is still in the Widget Extension target. If the file was copied (Option A), it should survive. If it was a direct file reference to `node_modules/`, it may need to be re-added.
4. Re-verify capabilities from **Step 4** — Capacitor may reset the App target's capabilities.
5. Rebuild both schemes.

**Recommendation**: Keep a copy of the modified `LiveActivityWidget.swift` in the `openspec/changes/pomodoro-native-status/` directory as a reference, so it can be easily re-applied.

---

## Widget Data Contract

For reference, here is the exact data format the JavaScript `PomodoroNativeService` sends to the widget:

### startActivity
```typescript
await LiveActivity.startActivity({
  id: `pomodoro-${Date.now()}`,
  attributes: {
    sessionType: 'focus' | 'shortBreak' | 'longBreak',
  },
  contentState: {
    remainingTime: '1500',   // seconds as string (25 min * 60)
    isPaused: '0',           // '0' = running, '1' = paused
  },
});
```

### updateActivity (on pause/resume/tick)
```typescript
await LiveActivity.updateActivity({
  id: 'pomodoro-...',
  contentState: {
    remainingTime: '1250',   // updated seconds
    isPaused: '0' | '1',
  },
});
```

### endActivity (on complete/reset)
```typescript
await LiveActivity.endActivity({
  id: 'pomodoro-...',
  contentState: {
    remainingTime: '0',
    isPaused: '0',
  },
  dismissalPolicy: 'immediate',
});
```

All values are **strings** in the `contentState` record. The widget parses numeric strings as needed.
