# Pendie — Product & Architecture Overview

## What is Pendie?

Pendie is a cross-platform personal productivity app for iOS and Android that unifies daily task management, habit tracking, Pomodoro focus sessions, and Google Calendar events into a single, coherent daily view. The goal is simple: one place to see what you need to do today, build the routines that matter, and stay focused.

The app targets individuals who juggle multiple productivity tools and want a streamlined experience that respects their time instead of demanding their attention.

---

## Core Features

### Today View
The central hub of the app. A scrollable daily dashboard — navigable via a horizontal date slider — that consolidates three distinct data streams into one screen:
- **Tasks** for the day, ordered by priority and user-defined position, with support for subtasks and one-tap completion.
- **Habits** scheduled for that weekday, shown as dismissible chips with a weekly completion bar.
- **Calendar events** pulled from Google Calendar, displayed inline so the user sees commitments alongside their to-dos.

### Task Management
Full task lifecycle: create, prioritize (high / medium / low), schedule to a date, nest subtasks, reorder via drag-and-drop, and delete. Tasks are sorted by completion status first, then by user position, then by priority. Optimistic UI updates rollback on failure — no spinners blocking the user for routine interactions.

### Habit Tracking
Habits are recurring actions tied to specific weekdays (stored as a bitmask for efficient querying). Each habit has a color, optional description, optional scheduled time, and optional category. The app computes a weekly completion percentage and surfaces it as a progress indicator. Users can reorder habits and toggle completion per day.

### Pomodoro Timer
A configurable focus timer implementing the Pomodoro Technique: work intervals (default 25 min) alternating with short breaks (5 min) and a long break every 4 sessions (15 min). Session transitions play an audio cue. Auto-start options are configurable. All settings persist to `localStorage` so they survive app restarts.

### Google Calendar Integration
Users can connect their Google Calendar via OAuth 2.0. Calendar events appear natively in the Today view alongside tasks and habits. The OAuth flow is handled entirely through Supabase Edge Functions — the mobile client never touches Google's API directly. Refresh tokens are AES-256 encrypted at rest. The integration includes server-side rate limiting backed by PostgreSQL to prevent abuse.

### Authentication
Email/password signup with email confirmation, Google Sign-In, and Apple Sign-In. Password reset flow included. Session state is managed globally via NgRx Signals and drives route guards across the app.

---

## Role: Founder & Principal Architect

Pendie is a solo-founded, independently built product. All architectural decisions, product design, backend infrastructure, and frontend implementation were made and executed by me.

Responsibilities included:
- Defining the product vision, feature set, and UX flow from scratch.
- Designing and implementing the full-stack architecture (mobile client + serverless backend + managed database).
- Writing all Supabase database migrations, RLS policies, and Edge Functions.
- Architecting the state management layer using the NgRx Signals `signalStore` pattern.
- Setting up the Supabase project, auth providers (Google OAuth, Apple), and environment configuration for both development and production.
- Making the call to adopt Angular's experimental zoneless change detection — betting on signal-based reactivity as the right foundation for a new app.

---

## Technical Architecture

### Frontend
| Concern | Approach |
|---|---|
| Framework | Angular 20 — standalone components, no NgModules |
| Change detection | Zoneless (`provideExperimentalZonelessChangeDetection`) |
| UI layer | Ionic 8 standalone — native-feel components on iOS and Android |
| Global state | NgRx Signals `signalStore` — typed, colocated, injectable |
| Local/ephemeral state | Angular Signals (`signal()`, `computed()`, `effect()`) |
| Forms | Angular Reactive Forms |
| Date utilities | `@formkit/tempo` |

The app follows a feature-based architecture with strict separation between `core/` (singletons), `shared/` (reusable UI), `pages/` (self-contained feature routes), and `store/` (global signal stores). Every component uses `OnPush` change detection and lazy-loaded routes.

### Backend
| Concern | Approach |
|---|---|
| Database + Auth | Supabase (PostgreSQL + GoTrue) |
| API | Supabase client (`@supabase/supabase-js`) via typed generated schema |
| Serverless functions | Supabase Edge Functions (Deno) |
| OAuth proxy | Custom Edge Function handles Google OAuth code exchange + token storage |
| Token security | AES-256 encryption on refresh tokens before persistence |
| Rate limiting | PostgreSQL-backed rate limit table consumed by Edge Functions |
| Deep linking | Custom URL scheme for OAuth callback routing on mobile |

### Key Architectural Decisions
- **Zoneless Angular**: eliminated Zone.js entirely, relying on Angular Signals for change detection. This reduces runtime overhead and makes reactivity explicit and traceable.
- **Optimistic UI across all mutations**: every create, update, delete, and reorder operation updates local signal state immediately and rolls back on error — the user never waits for network confirmation on routine actions.
- **Edge Functions as OAuth proxy**: keeping Google API credentials and token management server-side avoids exposing secrets to the mobile client and centralizes refresh token lifecycle management.
- **Bitmask recurrence**: habit weekday scheduling uses a single integer bitmask per habit, enabling single-column filtering in SQL without a join table.
- **Signal stores over RxJS**: deliberate choice to avoid Observable chains for state — the `signalStore` pattern keeps state transitions synchronous and readable, with async operations as plain `async/await` methods.

---

## Infrastructure & Tooling

- **Supabase**: managed PostgreSQL, GoTrue auth, Realtime (future use), Edge Functions on Deno Deploy.
- **Capacitor**: bridges the web app to native iOS/Android APIs.
- **Karma + Jasmine**: unit and integration tests for services and stores.
- **Angular CLI + Ionic CLI**: project scaffolding and build tooling.
- **TypeScript** throughout — generated types from Supabase schema keep the database contract enforced at compile time.

---

## Status

Active development. Core features (tasks, habits, Pomodoro, Google Calendar) are functional. The app targets initial release on the App Store and Google Play.
