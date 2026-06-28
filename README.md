# Pendie

A productivity mobile app built with Angular 20 + Ionic 8 + Capacitor. Manage daily tasks, build habits, and stay focused with a Pomodoro timer — all synced via Supabase.

---

## Features

- **Today View** — Daily task management with subtasks, notes, priorities, and recurring frequencies. Calendar section integrates Google Calendar events.
- **Habits** — Create and track habits with categories (Health, Work, Study, Finance, Mindful), custom frequency, daily reminders, and weekly progress visualization.
- **Pomodoro Timer** — Focus/break session management with configurable durations, long break intervals, and auto-start options.
- **Settings** — Theme selection (Light / Dark / Monochrome), language switching (EN / ES), Google Calendar integration, and account management.
- **Auth** — Email/password, Google OAuth, and Apple Sign-in. Includes forgot password and email confirmation flows.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Angular 20, standalone, **zoneless** |
| UI | Ionic 8 (`@ionic/angular/standalone`) |
| Mobile | Capacitor 8 (iOS + Android) |
| Backend | Supabase (`@supabase/supabase-js`) |
| State (shared) | NgRx Signals (`@ngrx/signals` — `signalStore`) |
| State (local) | Angular Signals (`signal()`, `computed()`, `effect()`) |
| Forms | Angular Reactive Forms |
| Dates | `@formkit/tempo` |
| i18n | `@ngx-translate/core` (EN / ES) |
| Styles | SCSS + Ionic CSS variables |
| Testing | Karma + Jasmine |

---

## Project Structure

```
src/
  app/
    core/             # Singleton services, guards, interceptors, models, constants
      services/
        auth/
        calendar/
        categories/
        habits/
        language/
        profiles/
        tasks/
        theme/
      guards/
      interceptors/
      models/
      constants/
    shared/           # Reusable components, directives, pipes, utils
      components/
        app-header/
        collapsible-section/
        input-field/
        pomodoro-timer-pill/
        progress-ring/
    pages/            # Feature pages — each folder is a self-contained route
      auth/
        login/
        signup/
        forgot-password/
        confirm/
      today/
      habits/
      pomodoro/
      settings/
      tabs/
    store/            # NgRx Signal stores for shared state
      auth.store.ts
      habits.store.ts
      tasks.store.ts
      calendar.store.ts
      pomodoro.store.ts
  assets/
    i18n/             # en.json, es.json
    images/
    icons/
  theme/              # Ionic CSS custom properties only
  global.scss
```

---

## Architecture Rules

- **No `NgModule`** — everything is `standalone: true`
- **Dependency injection** via `inject()` — never constructor injection
- **Inputs/Outputs** via `input()`, `output()`, `model()` — never `@Input()` / `@Output()`
- **Control flow** via `@if`, `@for`, `@switch` — never `*ngIf`, `*ngFor`
- **Change detection** — `ChangeDetectionStrategy.OnPush` on every component
- **Routing** — every route uses `loadComponent` (lazy loading)
- **Observables → Signals** via `toSignal()` — no `async` pipe
- **State rule** — shared/cross-route state → `signalStore`; component-scoped state → `signal()`
- **Services** — feature-only services stay inside the page folder; shared services go in `core/services/`

---

## Getting Started

### Prerequisites

- Node.js 20+
- Angular CLI: `npm install -g @angular/cli`
- Ionic CLI: `npm install -g @ionic/cli`
- Capacitor CLI: included in `devDependencies`

### Install

```bash
npm install
```

### Run in browser

```bash
npm start
# or
ionic serve
```

### Run on device / emulator

```bash
# iOS
ionic capacitor run ios

# Android
ionic capacitor run android
```

### Build

```bash
npm run build
ionic capacitor sync
```

### Tests

```bash
npm test
```

---

## Environment

Create `src/environments/environment.ts` with your Supabase credentials:

```typescript
export const environment = {
  production: false,
  supabaseUrl: 'YOUR_SUPABASE_URL',
  supabaseKey: 'YOUR_SUPABASE_ANON_KEY',
};
```

---

## App ID

`com.istrejo.pendie`
