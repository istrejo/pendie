# Feature: operations-center

Status: backlog, not started. Make Pendie the user's personal operations center, with several task timers running at once.
Branch: to be created. Tests: `npx ng test --watch=false --browsers=ChromeHeadless`.

## Specs

- S1. Pendie becomes a personal operations center ("mi centro de operaciones"). It must work for the user first; other people come later ("Primero que me sirva a mí para probarlo").
- S2. Several tasks can be tracked at the same time, live ("tener un time tracking en tiempo real de múltiples tareas"). Starting a timer for one task must not stop the timer of another: that is the Hive problem to solve ("si lo activo para otra me cancela el anterior").
- S3. Tasks from work tools can be tracked in Pendie: Hive first. Another job could use Trello or something else, so the source must not be tied to Hive.

## Tasks

- [ ] T1. Settle the open questions below and split this into deliveries.
- [ ] T2. Parallel timers on Pendie tasks (S2). Useful without any integration.
- [ ] T3. Hive integration (S3).

## Notes for whoever starts

- The proposed order (timers first, Hive second) is an assumption, not a user decision.
- The existing Pomodoro timer handles one focus session. Parallel timers are a different feature.
- According to the user, starting a timer in Hive cancels the previous one. Pendie must therefore keep its own timers and not rely on Hive's live timer. Hive's API has not been checked.
- Open: whether tracked time is sent back to Hive, and how overlapping time counts there (two tasks in parallel for one hour: two hours or one).
- Open: how Hive credentials are stored. They must stay on the server, never in the web app.

## Log

- L1 (2026-12-26, voice, transcribed): "Por otro lado, quiero que Pendy con esto también se convierta en mi centro de operaciones. Personal. Y que bueno, también le pueda servir a otras personas, pero hablaremos de eso luego. Primero que me sirva a mí para probarlo. Trabajo mucho con tareas de Hive en el trabajo, que puede ser, digamos, en otro trabajo, un Trello o qué sé yo. Donde tenga que llevar el time tracking de cada una de estas. Entonces, Hive solamente permite llevar el tracking de una por separado. La idea es que poder realizar múltiples tareas y tener un time tracking en tiempo real de múltiples tareas. Ya que con inteligencia artificial puedo adelantar varias. Así que podemos anotarlo para llevarlo también allí."
- L2 (2026-12-26, voice, transcribed): "Y lo de Hive es que yo puedo activar el cronómetro en Hive para una tarea, pero si lo activo para otra me cancela el anterior. Ese es el problema que quiero solucionar en mi ecosistema o plataforma. Pendy."
