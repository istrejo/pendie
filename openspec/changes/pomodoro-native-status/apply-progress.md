# Apply Progress: Pomodoro Native Status — PR 2 of 3

## Mode
Strict TDD — Karma/Jasmine, `ng test`

## Safety Net
Pre-existing baseline: 44 FAILED, 97 SUCCESS (141 executed). Failures in AppComponent, TasksSectionComponent, ScheduleSectionComponent — all missing TranslateService mock. Unrelated to pomodoro. No regression after PR 2: 44 FAILED, 144 SUCCESS (188 executed, 7 skipped).

## Completed Tasks — Cumulative (PR 1 + PR 2)

### Phase 1: Wall-Clock Timer Refactor — ✅ COMPLETE (PR 1)

- [x] 1.1 Add `startedAt`, `endAt`, and `endNotificationId` to `PomodoroState`.
- [x] 1.2 Replace decrement `tick()` with wall-clock compute.
- [x] 1.3 Add `recoverFromBackground()` to `PomodoroStore`.
- [x] 1.4 Register `App.addListener('resume', ...)` in `pomodoro.page.ts`.
- [x] 1.5 Create `pomodoro.store.spec.ts` with 17 unit tests.

### Phase 2: Native Bridge & Plugin Integration — ✅ COMPLETE (PR 2)

- [x] 2.1 Install `capacitor-live-activity`, `@capawesome-team/capacitor-android-foreground-service`, `@capacitor/local-notifications`.
- [x] 2.2 Create `src/app/pages/pomodoro/models/native-pomodoro.model.ts` with types. 3 tests.
- [x] 2.3 Create `src/app/pages/pomodoro/services/pomodoro-native.service.ts` with 4 bridge methods + InjectionToken DI.
- [x] 2.4 Wire `PomodoroStore` to inject `PomodoroNativeService` and call on lifecycle events.
- [x] 2.5 Update `capacitor.config.ts` with `LiveActivity` and `LocalNotifications` config.
- [x] 2.6 Create `pomodoro-native.service.spec.ts` with 20 unit tests.

## Files Changed — PR 2

| File | Action | Lines |
|------|--------|-------|
| `package.json` | Modified | +3 |
| `capacitor.config.ts` | Modified | +5 |
| `src/app/pages/pomodoro/models/native-pomodoro.model.ts` | Created | +16 |
| `src/app/pages/pomodoro/models/native-pomodoro.model.spec.ts` | Created | +35 |
| `src/app/pages/pomodoro/services/pomodoro-native.service.ts` | Created | +290 |
| `src/app/pages/pomodoro/services/pomodoro-native.service.spec.ts` | Created | +338 |
| `src/app/store/pomodoro.store.ts` | Modified | +10 / -2 |
| `src/app/store/pomodoro.store.spec.ts` | Modified | +146 / -32 |

**PR 2 total**: 849 insertions, 34 deletions (883 net change). Excl. package-lock.json.

## Deviations from Design
- **Platform detection**: Changed from `signal()` computed at construction to lazy getter — required for test mock configurability.
- **`serviceType`**: Used `as any` because plugin enum lacks `specialUse` member.
- **Resume uses `startNativeSession`**: Store's `startTimer()` handles both initial and resume; `resumeNativeSession` exists in the native service for future differentiation.
- **Model path**: `models/native-pomodoro.model.ts` per user instructions (design artifact said `services/pomodoro-native.types.ts`).

## Issues Found
- **ForegroundService enum incomplete**: Plugin types lack `specialUse`. Workaround: `as any` type assertion.
- **Capacitor Proxy in tests**: Avoided via InjectionToken DI pattern — plugins provided as injectable dependencies.

### TDD Cycle Evidence — Cumulative (PR 1 + PR 2)

| Task | Test File | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|------|-----------|-------|------------|-----|-------|-------------|----------|
| 1.1 | `pomodoro.store.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ➖ Single | ✅ Clean |
| 1.2 | `pomodoro.store.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ✅ 6 cases | ✅ Clean |
| 1.3 | `pomodoro.store.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ✅ 3 cases | ✅ Clean |
| 1.4 | — | — | N/A (new) | N/A | N/A | N/A | N/A |
| 1.5 | `pomodoro.store.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ✅ 6 cases | ✅ Clean |
| 2.1 | — | — | N/A | N/A | N/A | N/A | N/A |
| 2.2 | `native-pomodoro.model.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ➖ Single (structural) | ✅ Clean |
| 2.3 | `pomodoro-native.service.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ✅ 20 cases | ✅ Clean (removed dead imports/code) |
| 2.4 | `pomodoro.store.spec.ts` | Unit | ✅ 17/17 | ✅ Written | ✅ Passed | ✅ 7 new cases | ✅ Clean |
| 2.5 | — | — | N/A | N/A | N/A | N/A | N/A |
| 2.6 | `pomodoro-native.service.spec.ts` | Unit | N/A (new) | ✅ Written | ✅ Passed | ✅ 20 cases | ✅ Clean |

### Test Summary
- **PR 2 tests written**: 30 (3 model + 20 service + 7 store wiring)
- **PR 2 tests passing**: 30
- **Cumulative total**: 47 tests (17 from PR 1 + 30 from PR 2), all passing
- **Layers used**: Unit (47)
- **Pure functions created**: 2 (`formatMMSS`, `uniqueId` in native service)

## Commit History (PR 2 → feature/pomodoro-native-status)
```
e57ca24 feat(pomodoro): wire native service into PomodoroStore
55dbb3e feat(pomodoro): create PomodoroNativeService with platform routing
a04eaae feat(pomodoro): add native bridge type definitions
f0d599d build(deps): add capacitor native status plugins
3a02afd refactor(pomodoro): replace decrement timer with wall-clock anchors  ← PR 1 base
```

## Status
12/12 tasks complete. Phase 2 done. Ready for PR 3 (platform native configuration).
