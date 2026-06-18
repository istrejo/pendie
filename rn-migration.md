# Pendie — React Native Migration Stack

## Core Stack

| Concern | Current (Angular/Ionic) | React Native |
|---|---|---|
| Framework | Angular 20, zoneless | React Native + **Expo SDK 52** (bare workflow) |
| UI components | Ionic 8 | **React Native Paper** or **NativeWind** (Tailwind) |
| Navigation | Angular Router + ion-tabs | **React Navigation v7** (Stack + Bottom Tabs) |
| State (shared) | NgRx Signals (`signalStore`) | **Zustand** |
| State (local) | `signal()`, `computed()` | `useState`, `useReducer`, `useMemo` |
| Forms | Angular Reactive Forms | **React Hook Form + Zod** |
| Backend | `@supabase/supabase-js` | Same — no change |
| Dates | `@formkit/tempo` | Same — framework-agnostic |
| Styles | SCSS + Ionic CSS variables | StyleSheet API + NativeWind (if chosen) |
| Testing | Karma + Jasmine | **Jest + React Native Testing Library** |

---

## Auth

| Feature | Current | React Native |
|---|---|---|
| Email/password | Supabase Auth | Same |
| Google OAuth | `@capawesome/capacitor-google-sign-in` | `@react-native-google-signin/google-signin` |
| Apple Sign-in | `@capawesome/capacitor-apple-sign-in` | `@invertase/react-native-apple-authentication` |
| OAuth browser flow | `@capacitor/browser` | `expo-web-browser` |
| Deep links (confirm/reset) | `@capacitor/app` + deep-link service | `expo-linking` |

---

## Native Plugins

| Plugin | Current | React Native |
|---|---|---|
| Haptics | `@capacitor/haptics` | `expo-haptics` |
| Status bar | `@capacitor/status-bar` | `expo-status-bar` |
| Keyboard | `@capacitor/keyboard` | `react-native-keyboard-controller` |
| App lifecycle | `@capacitor/app` | `AppState` (built-in RN) |

---

## Features → Components

| Feature | Key pieces to rebuild |
|---|---|
| **Auth flow** | Login, Signup, ForgotPassword, Confirm screens — same Supabase calls |
| **Today** | DateSlider, TaskCard, HabitChip, CreateTaskSheet (bottom sheet), DatePickerModal |
| **Habits** | HabitCard, CreateHabitModal, WeeklyProgressChart |
| **Pomodoro** | Timer screen, Settings screen, PomodoroTimerPill (persistent), `pomodoro.store` → Zustand slice |
| **Settings** | Theme toggle — `AsyncStorage` instead of `localStorage` |
| **Calendar** | CalendarService maps 1:1 — only HTTP client changes |

### Special UI cases

| Component | Library |
|---|---|
| Bottom sheet (create task) | `@gorhom/bottom-sheet` |
| Progress ring | `react-native-svg` (custom) or `react-native-progress` |
| Weekly chart | `victory-native` or `react-native-gifted-charts` |
| Icons | `@expo/vector-icons` (Ionicons included) |
| Date picker | `react-native-date-picker` or `@react-native-community/datetimepicker` |

---

## Architecture

Same feature-based structure applies directly:

```
src/
  core/
    services/       # auth, habits, tasks, calendar — same Supabase calls
    guards/         # navigation guards (React Navigation `beforeRemove`)
    models/         # TypeScript interfaces — reuse as-is
  shared/
    components/     # AppHeader, InputField, ProgressRing, PomodoroTimerPill
    utils/          # recurrence-days.util — reuse as-is
  screens/          # replaces pages/
    auth/
    today/
    habits/
    pomodoro/
    settings/
  store/            # Zustand stores — one file per domain (auth, habits, tasks, pomodoro, calendar)
```

> `core/models/`, `shared/utils/`, and all Supabase service logic are **framework-agnostic** and can be copied with minimal changes.

---

## What stays the same

- `@supabase/supabase-js` — identical API
- `@formkit/tempo` — no dependency on Angular
- `database.types.ts` — generated types, copy as-is
- `recurrence-days.util.ts` — pure functions
- All Supabase service methods (`habits.service.ts`, `tasks.service.ts`, etc.)

## Biggest migration risks

1. **Pomodoro timer** — background timer on mobile needs `expo-background-fetch` or `expo-task-manager` to survive app suspension.
2. **Deep links** — OAuth and email confirm flows require scheme configuration in `app.json` + native entitlements.
3. **Google Sign-in** — requires SHA-1 fingerprint (Android) and OAuth client setup; more setup than Capacitor.
4. **Bottom sheet + keyboard avoidance** — Ionic handles this automatically; RN requires explicit `KeyboardAvoidingView` + `@gorhom/bottom-sheet` config.
