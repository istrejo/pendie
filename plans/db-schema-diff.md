# DB Schema Diff — Diagram vs Supabase

> Diagrama externo vs schema actual en `nvpkgrqfzrcwgigztymp`

---

## Tablas ausentes en Supabase (están en el diagrama)

### `categories`
| Column | Type |
|--------|------|
| id | uuid PK |
| user_id | uuid FK |
| name | text |
| color | text |
| icon | text |
| created_at | timestamptz |

**Impacto:** Alto. El diagrama agrupa habits y tasks bajo una categoría con nombre + color + ícono. Hoy tenemos `habits.color` (visual suelto) y `tasks.tag` (texto libre). Una tabla `categories` propia haría eso estructurado y reutilizable entre habits y tasks. Vale la pena para una v2.

---

### `sync_queue`
| Column | Type |
|--------|------|
| id | uuid PK |
| user_id | uuid FK |
| entity_type | text |
| entity_id | uuid |
| operation | text |
| status | text |
| payload | jsonb |
| retry_count | int |
| created_at | timestamptz |

**Impacto:** Bajo por ahora. Solo tiene sentido si la app va offline-first — mutaciones se encolan y sincronizan cuando vuelve la conexión. Complejidad alta sin beneficio inmediato. Dejar para cuando se implemente soporte offline real.

---

## Diferencias por tabla

### `profiles`

| Campo | Diagrama | Supabase actual | Acción |
|-------|----------|-----------------|--------|
| `email` | ✅ text | ❌ ausente | Conveniente (desnormalizado desde `auth.users`) |
| `full_name` | ✅ text | ❌ ausente | Útil para mostrar nombre en UI |
| `avatar_url` | ✅ text | ❌ ausente | Google Sign-In ya provee esto |
| `google_access_token` | ✅ text | ❌ ausente | Solo si se integra Google Calendar |
| `google_refresh_token` | ✅ text | ❌ ausente | Ídem |
| `google_calendar_id` | ✅ text | ❌ ausente | Ídem |
| `username` | ❌ | ✅ text | Nuestra app lo usa |
| `total_score` | ❌ | ✅ integer | Gamificación |
| `theme_preference` | ❌ | ✅ enum | Ya implementado |
| `pomodoro_*` | ❌ | ✅ x3 integer | Configuración Pomodoro por usuario |
| `updated_at` | ❌ | ✅ timestamptz | Trigger automático |

**Recomendación:** Agregar `full_name` y `avatar_url` — Google Sign-In ya los provee en el login, conviene guardarlos en profiles para mostrar en UI sin llamar a `auth.getUser()` cada vez. `email` es opcional (disponible en `auth.users`). Los campos Google Calendar solo si se integra esa feature.

---

### `habits`

| Campo | Diagrama | Supabase actual | Acción |
|-------|----------|-----------------|--------|
| `category_id` | ✅ uuid FK | ❌ ausente | Esperar a crear tabla `categories` |
| `description` | ✅ text | ❌ ausente | Valor medio — info adicional por hábito |
| `recurrence_days` | ✅ text | ❌ ausente | Más flexible que el enum `daily/weekly` |
| `scheduled_time` | ✅ time | ❌ ausente | Útil para notificaciones |
| `gcal_event_id` | ✅ text | ❌ ausente | Solo con Google Calendar |
| `last_synced_at` | ✅ timestamptz | ❌ ausente | Ídem |
| `color` | ❌ | ✅ text | Visual por hábito — útil |
| `frequency` | enum (daily/weekly) | ✅ enum | Menos flexible que `recurrence_days` |
| `current_streak` | ❌ | ✅ integer | Trigger automático — nuestra ventaja |
| `updated_at` | ❌ | ✅ timestamptz | Trigger automático |

**Recomendación:** Agregar `description` (trivial). `scheduled_time` vale para reminders. `recurrence_days` es más expresivo que el enum actual (podría ser "1,3,5" para Lun/Mie/Vie), pero es un cambio de modelo. Evaluar cuando se implemente recurrencia avanzada.

---

### `habit_logs`

| Campo | Diagrama | Supabase actual | Acción |
|-------|----------|-----------------|--------|
| `log_date` | ✅ date | ✅ `completed_date` | Mismo concepto, distinto nombre |
| `completed` | ✅ boolean | ❌ ausente | Redundante — la presencia del row ya indica completado |
| `notes` | ✅ text | ❌ ausente | Feature de journaling — valor medio |
| `completed_at` | ✅ timestamptz | ❌ ausente | Útil para analytics de hora del día |
| `updated_at` | ❌ | ✅ timestamptz | Trigger automático |

**Recomendación:** El campo `completed` boolean es innecesario — nuestro modelo de row-presence es más limpio (insert = completado, delete = descompletado). Agregar `notes` cuando se implemente journaling. `completed_at` es útil para analytics pero no urgente.

---

### `tasks`

| Campo | Diagrama | Supabase actual | Acción |
|-------|----------|-----------------|--------|
| `category_id` | ✅ uuid FK | ❌ ausente | Esperar tabla `categories` |
| `status` | ✅ text | ❌ (solo `is_completed` boolean) | Más flexible — ver nota |
| `due_at` | ✅ timestamptz | ✅ `due_date` timestamptz | Mismo concepto |
| `gcal_event_id` | ✅ text | ❌ ausente | Solo con Google Calendar |
| `last_synced_at` | ✅ timestamptz | ❌ ausente | Ídem |
| `priority` | text | ✅ enum (low/medium/high) | Nuestro enum es más seguro |
| `is_completed` | ❌ | ✅ boolean | Más directo que `status` para el caso binario |
| `completed_at` | ❌ | ✅ timestamptz | Útil para analytics |
| `parent_id` | ❌ | ✅ uuid self-FK | Subtareas — no está en el diagrama |
| `tag` | ❌ | ✅ text | Recién agregado |
| `updated_at` | ❌ | ✅ timestamptz | Trigger automático |

**Nota sobre `status` vs `is_completed`:** El diagrama usa `status: text` que podría ser "pending", "in_progress", "done", "cancelled". Más expresivo, pero rompe el modelo actual. Evaluar si se necesitan estados intermedios. Por ahora el boolean es suficiente para el Today View.

---

## Resumen de acciones

### Agregar pronto (bajo esfuerzo, alto valor)
- [ ] `profiles.full_name` — mostrar nombre del usuario en UI
- [ ] `profiles.avatar_url` — foto de perfil desde Google
- [ ] `habits.description` — info adicional por hábito

### Agregar en v2 (medio esfuerzo, alto valor)
- [ ] Tabla `categories` + `habits.category_id` + `tasks.category_id` — reemplazar `habits.color` y `tasks.tag`
- [ ] `habit_logs.notes` — journaling
- [ ] `habits.scheduled_time` — notificaciones por hábito

### No agregar ahora
- `sync_queue` — requiere arquitectura offline-first completa
- Campos `gcal_*` y `last_synced_at` — solo con integración Google Calendar
- `habit_logs.completed` boolean — redundante con row-presence pattern
- `tasks.status` text — el boolean actual es suficiente; migrar solo si se necesitan estados intermedios

### Nuestras ventajas sobre el diagrama
- `habits.current_streak` con trigger automático
- `tasks.parent_id` para subtareas
- `profiles.pomodoro_*` para configuración Pomodoro
- `updated_at` en todas las tablas con trigger
- Enums tipados para `priority`, `frequency`, `theme_preference`
- RLS completo con políticas por tabla
