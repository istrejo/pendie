# Pendie — Project Rules

## Stack

| Technology | Choice |
|---|---|
| Framework | Angular 20, standalone, **zoneless** (`provideExperimentalZonelessChangeDetection`) |
| UI | Ionic 8 (`@ionic/angular/standalone`) |
| Backend | Supabase JS (`@supabase/supabase-js`) |
| Auth | Email/password + Google OAuth + Apple Sign-in |
| Shared state | NgRx Signals (`@ngrx/signals` — `signalStore`) |
| Local/ephemeral state | Plain Angular Signals (`signal()`, `computed()`, `effect()`) |
| Forms | Angular Reactive Forms (native — no Zod) |
| HTTP | `provideHttpClient` (prep for future NestJS migration) |
| Dates | `@formkit/tempo` |
| Styles | SCSS + Ionic CSS variables |
| Local storage | `localStorage` (minimal — theme only) |
| Testing | Karma + Jasmine |

**Excluded intentionally**: Zod, TanStack Query, `@capacitor/preferences`, `date-fns`.

## State Management Rules

- **NgRx Signals (`signalStore`)**: state shared across multiple components/routes — auth session, habits, tasks.
- **Plain Angular Signals**: local/ephemeral state — Pomodoro timer, UI toggles, component-level state.
- Rule: if state crosses component boundaries or survives navigation → `signalStore`. If it dies with the component → `signal()`.

## Architecture

Feature-based architecture. Every piece of code has exactly one home. When in doubt, apply the Single Responsibility Principle before adding a file.

```
src/
  app/
    core/             # Singleton services, guards, interceptors, models, constants
    shared/           # Reusable components, directives, pipes, utils
    pages/            # Feature pages — each folder is a self-contained page
    store/            # NgRx Signal stores for shared state (auth, habits, tasks)
    app.routes.ts
    app.component.ts
  assets/
    images/
    icons/
    i18n/
  environments/
  theme/              # Ionic CSS variables only
  global.scss
```

### core/

Loaded once. Never import `CoreModule` from a feature.

- `services/` — singleton services (HTTP, auth, storage)
- `guards/` — route guards
- `interceptors/` — HTTP interceptors
- `models/` — shared TypeScript interfaces and types
- `constants/` — app-wide constants and enums

### shared/

Reusable across features. No business logic here.

- `components/` — presentational UI components
- `directives/` — custom Angular directives
- `pipes/` — custom pipes
- `utils/` — pure functions and helpers

### pages/

Each page is a self-contained folder (lazy-loaded route). Structure inside each page:

```
pages/
  my-page/
    components/       # components used only by this page
    services/         # services scoped to this page
    my-page.page.ts
    my-page.page.html
    my-page.page.scss
    my-page.routes.ts
```

- One folder per route/page.
- Page-specific services live inside the page folder — do NOT put them in `core/`.
- Shared across 2+ pages → move to `shared/`.

### store/

NgRx Signal stores for global shared state only. If state is local to a feature, keep it in the feature.

```
store/
  auth.store.ts
  habits.store.ts
  tasks.store.ts
```

## Angular Conventions

- **No `NgModule`** — everything is `standalone: true`.
- **Control flow syntax**: use `@if`, `@for`, `@switch`, `@empty`. Never `*ngIf`, `*ngFor`, `*ngSwitch`.
- **Dependency injection**: use `inject()`. Never constructor injection.
- **Inputs/Outputs**: use `input()`, `output()`, `model()`. Never `@Input()` / `@Output()`.
- **Change detection**: `ChangeDetectionStrategy.OnPush` on every component.
- **Lazy loading**: every route uses `loadComponent`.
- **No `async` pipe**: convert Observables to Signals with `toSignal()` from `@angular/core/rxjs-interop`.
- File naming: `kebab-case.type.ts` — e.g. `auth.service.ts`, `user.model.ts`, `home.page.ts`
- One class/component per file.
- No barrel files (`index.ts`) unless the folder has 4+ exports.
- `theme/variables.scss` for Ionic CSS custom properties only — no component styles there.
- `global.scss` for global resets and utility classes only.

## Ionic Standalone Import Rules

**UI components** → import from `@ionic/angular/standalone`, add to `imports[]`:
```typescript
import { IonHeader, IonContent, IonButton } from '@ionic/angular/standalone';

@Component({
  imports: [IonHeader, IonContent, IonButton],
})
```

**Controllers** (Modal, ActionSheet, Alert, Toast, Loading) → import from `@ionic/angular`, inject as service — do NOT add to `imports[]`:
```typescript
import { ModalController } from '@ionic/angular';

private modal = inject(ModalController);
```

**Icons** → call `addIcons()` in the component or globally in `app.config.ts`:
```typescript
import { addIcons } from 'ionicons';
import { checkmark, close } from 'ionicons/icons';
addIcons({ checkmark, close });
```

## What goes where — quick reference

| Thing | Where |
|---|---|
| HTTP calls | `core/services/` |
| Auth guard | `core/guards/` |
| Token interceptor | `core/interceptors/` |
| Shared button component | `shared/components/` |
| Format currency pipe | `shared/pipes/` |
| Feature-only modal | `pages/my-page/components/` |
| Feature-only service | `pages/my-page/services/` |
| App-wide interface | `core/models/` |
| Shared state store | `store/` |

## Workflow

This project uses Organic Driven Development (ODD). Do not create OpenSpec or SDD artifacts.

- **Small change** (understood, low risk, resumable from the diff): implement it directly, no task document.
- **Large change**: create `odd/tasks/<feature-name>.md` before the first source write, with `## Specs`, `## Tasks` and `## Log`.
- Work on a feature branch, one commit per task, with tests alongside the behavior.
- Database migrations get their own commit. Never apply them to a remote project without explicit approval.
- `docs/specs/` holds behavior specs kept from earlier work. Update one when you change the behavior it describes; new features do not need one.

## Documentation

- Classes with non-obvious purpose → one-line JSDoc on the class.
- Complex methods (multi-step logic, domain rules, non-obvious side effects) → concise JSDoc. One sentence per method; two max.
- Simple getters, trivial wrappers, self-explanatory names → no comment.
- Never describe WHAT the code does — only WHY or the non-obvious constraint.

## Ionic-specific

- Layout handled by Ionic components (`ion-header`, `ion-content`, `ion-tabs`, `ion-menu`) — no `layout/` folder needed.
- Pages scaffold from Ionic CLI: `ionic g page pages/my-page`
- Native plugins go through services in `core/services/` — never call Capacitor plugins directly from a component.
