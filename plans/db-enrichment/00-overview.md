# DB Enrichment Plan

> **Branch:** `feat/db-enrichment`
> **Depends on:** Phase 2 backend complete

---

## Objetivo

Enriquecer el schema con columnas de alto valor / bajo esfuerzo identificadas en el diff con el diagrama externo. Sin romper el modelo actual.

## Fases

| Phase | Qué | Esfuerzo |
|-------|-----|----------|
| [01](./01-simple-columns.md) | Columnas sueltas: `full_name`, `avatar_url`, `description`, `notes`, `completed_at`, `scheduled_time` | Pequeño |
| [02](./02-categories.md) | Tabla `categories` + FKs en habits/tasks | Medio |
| [03](./03-future-offline.md) | *(Futuro)* Tabla `sync_queue` para soporte offline-first | — |

---

## Qué NO entra en este plan

- `google_access_token / refresh_token / calendar_id` → solo con integración Google Calendar
- `habit_logs.completed` boolean → redundante, nuestro row-presence pattern es superior
- `tasks.status` text → el boolean `is_completed` es suficiente hoy
- `habits.recurrence_days` → evaluar cuando se implemente recurrencia avanzada
