import ActivityKit
import WidgetKit
import SwiftUI

@available(iOS 16.2, *)
public struct GenericAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        public var values: [String: String]
        public init(values: [String: String]) { self.values = values }
    }

    public var id: String
    public var staticValues: [String: String]

    public init(id: String, staticValues: [String: String]) {
        self.id = id
        self.staticValues = staticValues
    }
}

// Unique names to avoid redeclaration with other widgets
// MARK: - Live Activity Widget

@available(iOS 16.2, *)
struct PomodoroLiveActivityWidget: Widget {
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

