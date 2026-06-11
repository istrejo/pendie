# Phase 2 — Categories

> **Status:** 🔲 Pending
> **Depends on:** Phase 1 complete
> **Impact:** Estructural — nueva tabla + FKs nullable en habits y tasks

---

## Objetivo

Reemplazar `habits.color` (text libre) y `tasks.tag` (text libre) por una entidad `categories` propia con nombre, color e ícono. FKs nullable para no romper datos existentes.

---

## Migrations

### 001 — Crear tabla `categories`

```sql
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  color text null,
  icon text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.categories enable row level security;

create trigger on_categories_updated
  before update on public.categories
  for each row execute procedure public.handle_updated_at();
```

### 002 — RLS policies para `categories`

```sql
create policy "Users can view own categories"
  on public.categories for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own categories"
  on public.categories for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own categories"
  on public.categories for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own categories"
  on public.categories for delete
  to authenticated
  using ((select auth.uid()) = user_id);
```

### 003 — FK en `habits`

```sql
alter table public.habits
  add column category_id uuid null references public.categories(id) on delete set null;
```

> `on delete set null` — si se borra la categoría, el hábito queda sin categoría. No se pierde.

### 004 — FK en `tasks`

```sql
alter table public.tasks
  add column category_id uuid null references public.categories(id) on delete set null;
```

---

## TypeScript Types Regeneration

```bash
npx supabase gen types typescript \
  --project-id nvpkgrqfzrcwgigztymp \
  > src/app/shared/types/database.types.ts
```

---

## Angular — cambios requeridos

### `CategoriesService` — `core/services/categories/categories.service.ts` (nuevo)

```typescript
export type CreateCategoryDto = Pick<TablesInsert<'categories'>, 'name' | 'color' | 'icon'>;

getCategories(): Promise<Category[]>
createCategory(dto: CreateCategoryDto): Promise<Category>
updateCategory(id: string, updates: Partial<Category>): Promise<Category>
deleteCategory(id: string): Promise<void>
```

### `HabitsService`
- Agregar `category_id` a `CreateHabitDto`
- `getHabitsForDate` ya retorna todos los campos — `category_id` aparece automáticamente

### `TasksService`
- Agregar `category_id` a `CreateTaskDto`
- `getTasksForDate` ya retorna todos los campos

### `HabitsStore` / `TasksStore`
- Sin cambios estructurales — los tipos se actualizan solos tras regen

### UI
- Selector de categoría en formularios de crear/editar hábito y tarea
- Mostrar color/ícono de categoría en `HabitChipComponent` y `TaskCardComponent`
- `habits.color` queda como fallback si `category_id` es null

---

## Estrategia de migración de datos existentes

`habits.color` y `tasks.tag` quedan como están (no se borran).

Cuando el usuario asigne una categoría desde la UI:
- `habits.category_id` → apunta a la categoría
- `habits.color` → puede quedar como override local o deprecarse en v3

No hay migración automática de datos — el usuario categoriza manualmente sus hábitos/tareas existentes.

---

## Checklist

- [ ] Migration 001 — Tabla `categories` + trigger `updated_at`
- [ ] Migration 002 — RLS policies
- [ ] Migration 003 — `habits.category_id` FK
- [ ] Migration 004 — `tasks.category_id` FK
- [ ] Regenerar TypeScript types
- [ ] Crear `CategoriesService`
- [ ] Actualizar `CreateHabitDto` y `CreateTaskDto`
- [ ] UI: selector de categoría en forms
- [ ] UI: mostrar color/ícono de categoría en chips y cards
