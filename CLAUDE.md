# Pendie — Project Rules

## Stack

Ionic + Angular (standalone components). Capacitor for native.

## Architecture

Feature-based architecture. Every piece of code has exactly one home. When in doubt, apply the Single Responsibility Principle before adding a file.

```
src/
  app/
    core/             # Singleton services, guards, interceptors, models, constants
    shared/           # Reusable components, directives, pipes, utils
    pages/            # Feature pages — each folder is a self-contained page
    store/            # Global state (signals, NgRx, or custom)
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

Global state only. If state is local to a feature, keep it in the feature.

- `actions/`
- `reducers/`
- `effects/`
- `selectors/`

## Conventions

- File naming: `kebab-case.type.ts` — e.g. `auth.service.ts`, `user.model.ts`, `home.page.ts`
- One class/component per file.
- Standalone components only — no NgModules.
- Lazy-load every feature route.
- No barrel files (`index.ts`) unless the folder has 4+ exports.
- `theme/variables.scss` for Ionic CSS custom properties only — no component styles there.
- `global.scss` for global resets and utility classes only.

## What goes where — quick reference

| Thing | Where |
|---|---|
| HTTP calls | `core/services/` |
| Auth guard | `core/guards/` |
| Token interceptor | `core/interceptors/` |
| Shared button component | `shared/components/` |
| Format currency pipe | `shared/pipes/` |
| Feature-only modal | `features/my-feature/components/` |
| Feature-only service | `features/my-feature/services/` |
| App-wide interface | `core/models/` |
| Feature-only interface | `features/my-feature/my-feature.model.ts` |

## Ionic-specific

- Layout is handled by Ionic components (`ion-header`, `ion-content`, `ion-tabs`, `ion-menu`) — no `layout/` folder needed.
- Pages scaffold from Ionic CLI: `ionic g page pages/my-page`
- Native plugins go through services in `core/services/` — never call Capacitor plugins directly from a component.
