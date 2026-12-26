# Feature: ui-linea

Rebuild the app UI on the approved final proposal: day timeline (A), full-screen focus (B), pill tab bar (C).
Branch: `feat/ui-linea` (on top of `chore/adopt-odd`). Delivery: ask-on-risk. Tests: `npx ng test --watch=false --browsers=ChromeHeadless`. Baseline: 188 pass, 7 skipped.
Design: https://claude.ai/artifact/7iT3WwaCa35TmmuV3FpSz6 (artboards `F-*`; token values in `F-Guia`).

## Specs

- S1. Audit P0: pending habit chips must be readable in every theme.
- S2. Audit P0: a failed load must show an error with a retry, never the "Nothing scheduled" state.
- S3. Remove the Monochrome theme ("si quitalo"). A saved `monochrome` preference becomes light.
- S4. Tokens from `F-Guia` in light and dark: colors, Barlow and Barlow Condensed, radius 8 for cards and controls, 12 for tabs and timer buttons. Amber marks only now, the main action and high priority.
- S5. Accessibility base from the audit: touch targets of at least 44px, visible focus, named icon buttons, zoom allowed, reduced motion respected.
- S6. Tabs from proposal C ("el tabs debe ser el de c, me gusta bastante"): Today, Habits, Focus, with a filled active pill. Settings moves to the screen headers.
- S7. Tasks get an optional time and duration. The migration has its own commit and is not applied to Supabase without explicit approval. The app must keep working before it is applied.
- S8. Today: week strip in the header, one timeline with tasks, habits and Google Calendar events, a "now" marker, free gaps that suggest a pending task that fits, and a section for items without a time. The line stays visible on a day without times ("now" and the rest of the day free), and items without a time are light rows on the same rail.
- S9. Google Calendar can be connected and disconnected from Settings.
- S10. Habits: each habit shows its week as stops on a line and a "mark today" button; the header sums the week.
- S11. New task: what, how long, where it fits today, priority; note, repeat and subtasks stay available.
- S12. Focus tab picks task and session length, then opens a full-screen timer without tabs. Breaks use the amber screen and offer pending habits.

Behavior that must survive: edit and delete tasks, subtasks, reorder of untimed tasks, repeat options, date picker, pull to refresh, habit create/edit/delete/reorder, Pomodoro settings and native status.

## Tasks

- [x] T1. P0 fixes (S1, S2 for Today; Habits load error lands with T6). Inline. RED: 4 missing-member failures; GREEN: 194 pass.
- [x] T2. Tokens, type, accessibility base, remove Monochrome (S3, S4, S5). Inline. GREEN: 198 pass, lint clean. Risk: none.
- [x] T3. Tab bar, headers, Settings with Google Calendar (S5, S6, S9). Inline. Same commit as T2: both edit the same files. GREEN: 198 pass. Risk: none.
- [x] T4. Task time and duration: migration, types, save path (S7). Inline. RED: 10 type errors; GREEN: 201 pass. Two commits (migration, then code). Migration written, NOT applied. Risk: item 1 (schema change) -> covered by T9.
- [x] T5. Today timeline (S8). Inline. GREEN: 211 pass; rendered light, dark, es, en. Also fixes "Add task" on an empty day, which did nothing. Risk: none.
- [x] T6. Habits (S10, rest of S2). Inline. GREEN: 221 pass; rendered light and dark. The page now lists every active habit, not only those due today. A reminder switched on without picking a time now saves 08:00 instead of nothing. Risk: none.
- [x] T7. New task sheet (S11). Inline. GREEN: 229 pass; rendered light and dark, all controls at least 44px. A failed save keeps the sheet open with a message. Risk: none.
- [x] T8. Focus setup, session and break (S12). Inline. GREEN: 235 pass; production build passes; rendered light, dark and 320px. `/focus` without a session redirects to the Focus tab. Risk: none.
- [x] T9. Independent verification of the whole feature (baseline `3c74c66`). No blockers. Fixed one advisory: "Task done" skipped the task when the loaded day no longer held it. RED: 2 missing-member failures. Risk: none.
- [x] T10. Line always visible and "No time" as light rows (S8). Inline. RED: `showTimeline` missing; GREEN: 246 pass, lint and production build pass; rendered light, dark, es, en, empty day, failed load, swipe and drag. Also gives dragged rows a real preview (they were invisible). Risk: none.

## Log

- L1 (2026-12-19, user, verbatim): "Usa /impeccable audit y analiza el proyecto y su design systmen, dame un reporte de sto y genera tres propuestas para una ui diferente para nuestra app. siente libre de cambiar casas en estas propuestas y agregalas en un artifact para poder tomar una descicion"
- L2 (user): "me gusta tu recoemndacion pero el tabs debe ser el de c, me gusta bastante"; then "crea la propeusta final".
- L3 (user, on removing Monochrome and starting the implementation): "si quitalo".
- L4 (finding): `get_tasks_for_date` returns JSON and its SQL is not in this repo. Before applying the migration, confirm it returns the new columns.
- L5 (finding, T9): not exercised: the migration SQL, device tests. Open: the Today page keeps the previous day after midnight until a day is picked.
- L6 (user, on the native review): "si, corre el review cuando termine el verificador".
- L7 (2026-12-26, user, verbatim): "Nos queda pendietne algo del nuevod esign? veo que el home aun no concuerda"; then "Sí, con filas livianas. Línea siempre visible y "Sin hora" en filas sobre el riel; no toco la migración".
- L8 (decision, T10): rows instead of the artboard's chips, to keep subtasks, reorder and swipe to delete. After a failed load the empty line is hidden, so the day is not presented as free.
- L9 (finding, T10): until the migration is applied, saving a task from a free gap fails because the gap fills in a time. Already present before T10: dragging a task down with the mouse also triggers pull to refresh, and that reload can undo the new order.
- L10 (2026-12-26, pre-merge review): opening a task with a date threw, because `due_date` arrives as `2026-12-26T00:00:00+00:00` and the sheet expected `2026-12-26`. RED then GREEN, 247 pass.
- L11 (2026-12-26, read-only check of Supabase, resolves L4): `get_tasks_for_date` selects `t.*` from `tasks`, so it returns the new columns without changes. Two older local migrations, `20260628120000` and `20260628120001`, are not applied remotely.
- L12 (2026-12-26, user approved): migration `task_time_and_duration` applied to Supabase and verified. Its file was renamed to the version Supabase recorded, `20261226022652`. This closes the limitation in L9.
