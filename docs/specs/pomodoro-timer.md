# Pomodoro Timer Specification

## Purpose

Core Pomodoro timer engine with wall-clock synchronization for background resilience. Manages session lifecycle (focus, short break, long break) with accurate countdown that survives app backgrounding.

## Requirements

### Requirement: Wall-Clock Timer Strategy

The system MUST use a wall-clock strategy to maintain timer accuracy across background/foreground transitions.

When the timer starts, the system MUST record `startedAt` (epoch milliseconds) and compute `endAt = startedAt + (timeRemaining * 1000)`.

On each tick, the system MUST compute `timeRemaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000))` instead of decrementing by 1.

On app resume from background, the system MUST recompute `timeRemaining` from wall-clock elapsed time and trigger session completion if elapsed exceeds duration.

#### Scenario: Timer accuracy after backgrounding

- GIVEN a 25-minute focus session is running
- WHEN the user backgrounds the app for 10 minutes and returns
- THEN `timeRemaining` shows approximately 15:00 (within 2-second tolerance)
- AND the elapsed area on screen reflects the correct proportion

#### Scenario: Session completes while backgrounded

- GIVEN a 5-minute short break is running
- WHEN the user backgrounds the app for 6 minutes and returns
- THEN the session is detected as complete on resume
- AND the next session type is set automatically
- AND the session-end sound plays (if not muted)

#### Scenario: Timer start records wall-clock anchor

- GIVEN the timer is paused at 18:30 remaining
- WHEN the user resumes the timer
- THEN `startedAt` is set to `Date.now()` and `endAt` is set to `Date.now() + (18 * 60 + 30) * 1000`

### Requirement: Timer State Machine

The timer MUST follow this state machine:

```
States: idle | running | paused

Transitions:
  idle    → running   [startTimer]
  running → paused    [pauseTimer]
  paused  → running   [startTimer / resumeTimer]
  running → idle      [resetTimer]
  paused  → idle      [resetTimer]
  running → idle      [sessionComplete → auto-transition to next session]
```

On session complete, the system MUST transition to the next session type and enter `idle` or `running` based on auto-start settings.

#### Scenario: Idle to running

- GIVEN the timer is in `idle` state with 25:00 remaining
- WHEN `startTimer()` is called
- THEN the state transitions to `running`
- AND `startedAt` and `endAt` are recorded

#### Scenario: Running to paused preserves remaining

- GIVEN the timer is `running` with 18:30 remaining
- WHEN `pauseTimer()` is called
- THEN the state transitions to `paused`
- AND `timeRemaining` is frozen at the current wall-clock value

#### Scenario: Paused to running recalculates anchor

- GIVEN the timer is `paused` at 18:30
- WHEN `startTimer()` is called
- THEN the state transitions to `running`
- AND `startedAt` is reset to `Date.now()`
- AND `endAt` is set to `Date.now() + 18:30 in ms`

#### Scenario: Session complete auto-transitions

- GIVEN a focus session completes and `autoStartBreaks` is true
- WHEN the timer reaches zero
- THEN the session type changes to `shortBreak` (or `longBreak`)
- AND the timer auto-starts with the break duration

### Requirement: Focus Setup and Session Screens

The Focus tab MUST let the user pick one of today's pending tasks, or none, and a session length, then start. The chosen length MUST be saved as the focus duration.

While a session is active (running, paused midway, or on a break) the Focus tab MUST offer to return to it or end it, and MUST NOT allow changing the length there.

A session MUST run on its own full-screen route (`/focus`), outside the tabs. Opening that route without an active session MUST redirect to the Focus tab.

#### Scenario: Leaving the session screen

- GIVEN a focus session is running
- WHEN the user leaves the full-screen view
- THEN the timer keeps running
- AND the Focus tab offers the way back

#### Scenario: Finishing a task early

- GIVEN a focus session is active for a task
- WHEN the user chooses "Task done"
- THEN the task and its subtasks are marked complete
- AND the session ends and the timer returns to an idle focus session

#### Scenario: Break with pending habits

- GIVEN a break starts and some of today's habits are pending
- WHEN the break screen is shown
- THEN up to three pending habits can be marked from it
- AND a marked habit stays visible until the next break

### Requirement: Background Recovery

The system MUST listen for app state changes (foreground/background) and recover timer state on resume, whichever screen is open.

On resume, if the timer was `running`:
1. Recompute `timeRemaining` from `endAt - Date.now()`.
2. If `timeRemaining <= 0`, trigger session completion.
3. Otherwise, restart the `setInterval` tick loop.

#### Scenario: Resume with time remaining

- GIVEN the timer was `running` when backgrounded
- WHEN the app resumes and `endAt - Date.now() > 0`
- THEN `timeRemaining` is updated from wall-clock
- AND the `setInterval` tick loop restarts

#### Scenario: Resume after session expired

- GIVEN the timer was `running` when backgrounded
- WHEN the app resumes and `endAt - Date.now() <= 0`
- THEN session completion logic fires immediately
- AND the next session is prepared

### Requirement: Migration from Decrement Timer

The existing `setInterval`-based decrement timer MUST be replaced with the wall-clock strategy.

The `timerIntervalId` state field MUST be retained for interval management but MUST NOT be the source of truth for remaining time.

The `timeRemaining` field MUST be derived from wall-clock computation on each tick, not from decrementing.

Existing `localStorage` settings persistence MUST remain unchanged.

#### Scenario: Existing settings preserved

- GIVEN the user has custom settings in `localStorage` (e.g., 30-min focus)
- WHEN the app is updated with the wall-clock timer
- THEN the custom settings are loaded and used correctly

#### Scenario: No regression in UI controls

- GIVEN the session screen with start, pause, skip and end controls
- WHEN the wall-clock timer replaces the decrement timer
- THEN all UI controls function identically to the previous behavior
- AND the formatted time display (MM:SS) remains accurate
