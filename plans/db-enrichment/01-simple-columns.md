# Phase 1 — Simple Column Additions

> **Status:** 🔲 Pending
> **Supabase project:** `nvpkgrqfzrcwgigztymp`
> **Impact:** Backward compatible — todas nullable, sin breaking changes

---

## Migrations

### 001 — `profiles.full_name` + `profiles.avatar_url`

```sql
alter table public.profiles
  add column full_name text null,
  add column avatar_url text null;
```

### 002 — Update `handle_new_user` trigger to capture Google metadata

```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;
```

> Google Sign-In via Supabase popula `raw_user_meta_data` con `full_name` y `avatar_url` automáticamente.
> El trigger ya existe — solo se reemplaza la función.
> **Nota de seguridad:** `raw_user_meta_data` es user-editable, NO usar para autorización. Solo para display.

### 003 — `habits.description`

```sql
alter table public.habits
  add column description text null;
```

### 004 — `habits.scheduled_time`

```sql
alter table public.habits
  add column scheduled_time time null;
```

> Base para notificaciones locales (push/local notifications). No requiere lógica adicional hoy — solo almacenar el dato.

### 005 — `habit_logs.notes` + `habit_logs.completed_at`

```sql
alter table public.habit_logs
  add column notes text null,
  add column completed_at timestamptz null;
```

> `notes`: journaling por completación.
> `completed_at`: también requerido por el plan de streaks/stats para analytics de hora del día.

### 006 — Auto-populate `habit_logs.completed_at` on insert

```sql
create or replace function public.handle_habit_log_completed_at()
returns trigger language plpgsql as $$
begin
  if new.completed_at is null then
    new.completed_at = now();
  end if;
  return new;
end;
$$;

create trigger on_habit_log_insert_completed_at
  before insert on public.habit_logs
  for each row execute procedure public.handle_habit_log_completed_at();
```

> Permite override manual (para imports históricos) pero setea `now()` por defecto.

---

## TypeScript Types Regeneration

Después de todas las migraciones:

```bash
npx supabase gen types typescript \
  --project-id nvpkgrqfzrcwgigztymp \
  > src/app/shared/types/database.types.ts
```

---

## Angular — cambios requeridos

### `ProfilesService`
- `getProfile()` ya retorna `Tables<'profiles'>` — `full_name` y `avatar_url` aparecen automáticamente tras regen de tipos. Sin cambios de código.

### `HabitsService`
- `CreateHabitDto` — agregar `description` y `scheduled_time` al Pick:
  ```typescript
  export type CreateHabitDto = Pick<
    TablesInsert<'habits'>,
    'title' | 'color' | 'frequency' | 'description' | 'scheduled_time'
  >;
  ```

### `HabitsService.toggleCompletion`
- Agregar soporte opcional para `notes` en el insert de `habit_logs`:
  ```typescript
  async toggleCompletion(habitId: string, date: Date, notes?: string): Promise<void>
  // En el insert:
  .insert({ habit_id: habitId, user_id: this.userId, completed_date: dateStr, notes })
  ```

### `app-header` o componente de perfil
- Mostrar `profile.avatar_url` como foto de perfil
- Mostrar `profile.full_name` en lugar de `profile.username` si está disponible:
  ```typescript
  displayName = computed(() => profile().full_name ?? profile().username ?? 'User');
  ```

---

## Checklist

- [ ] Migration 001 — `profiles.full_name` + `avatar_url`
- [ ] Migration 002 — Update `handle_new_user` trigger
- [ ] Migration 003 — `habits.description`
- [ ] Migration 004 — `habits.scheduled_time`
- [ ] Migration 005 — `habit_logs.notes` + `completed_at`
- [ ] Migration 006 — `completed_at` auto-trigger
- [ ] Regenerar TypeScript types
- [ ] Actualizar `CreateHabitDto` en `HabitsService`
- [ ] Actualizar `toggleCompletion` para aceptar `notes` opcional
- [ ] Mostrar `full_name` / `avatar_url` en UI de perfil
