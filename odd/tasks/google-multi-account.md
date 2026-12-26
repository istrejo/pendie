# Feature: google-multi-account

Status: backlog, not started. Reactivate Google sign-in and let one user connect several Google Calendar accounts.
Branch: to be created. Tests: `npx ng test --watch=false --browsers=ChromeHeadless`.

## Specs

- S1. Google sign-in works again ("Tenemos que reactivar lo que es Google Sign In"), including on https://pendie.trejodev.com.
- S2. The Google Calendar connection works again ("la conexión con Google Calendar").
- S3. The calendar connection is multi-account ("que esa conexión con Google Calendar también sea multicuenta"): for example, a work calendar and a personal calendar at the same time.

## Tasks

- [ ] T1. Find out what stops Google sign-in today and restore it (S1).
- [ ] T2. Restore the single-account calendar connection end to end (S2).
- [ ] T3. Schema and functions: several connections per user (S3). Risk: items 1 and 2 (stored data, credentials). Migration in its own commit, applied only with explicit approval.
- [ ] T4. Settings lists every account with its own connect and disconnect; Today merges the events of all accounts (S3).

## Notes for whoever starts

- The Google buttons on login and signup and the calendar row in Settings are present in the code. What is failing has not been diagnosed.
- Supabase settings to check first: Auth redirect URLs must include `https://pendie.trejodev.com/**`, and the `APP_WEB_REDIRECT` function secret must point to the web app.
- Today one user has one connection: `google-calendar-callback` upserts with `onConflict: 'user_id'`, and `google-calendar-events` reads by `user_id`.
- As of 2026-12-26, migrations `20260628120000` and `20260628120001` are not applied remotely. They are needed before redeploying the calendar functions.
- Open: whether each account needs a label or color, and whether an account can be hidden without disconnecting it.

## Log

- L1 (2026-12-26, voice, transcribed): "Tenemos que reactivar lo que es Google Sign In, la conexión con Google Calendar quiero que esa conexión con Google Calendar también sea multicuenta porque puede que conecte el calendar del trabajo tanto y en mi calendar personal. Eso anótalo en pendientes o en una tarea ODD."
