# Phase 3 (Futuro) — Soporte Offline / sync_queue

> **Status:** 🔲 No implementar hasta decisión explícita
> **Prerequisito:** Arquitectura offline-first definida

---

## Por qué no ahora

`sync_queue` es infraestructura para un patrón offline-first completo. Requiere:

1. Interceptor que captura mutaciones fallidas por falta de conexión
2. Queue processor que reintenta en background cuando vuelve la red
3. Conflict resolution — qué pasa si el mismo dato cambió en server y en local
4. Estado visual de "pendiente de sync" en la UI

Implementar la tabla sin la capa de procesamiento no sirve de nada.

---

## Schema propuesto (cuando sea el momento)

```sql
create table public.sync_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  entity_type text not null,   -- 'habit_log' | 'task' | 'habit'
  entity_id uuid not null,
  operation text not null,     -- 'insert' | 'update' | 'delete'
  status text not null default 'pending',  -- 'pending' | 'processing' | 'done' | 'failed'
  payload jsonb not null,
  retry_count int not null default 0,
  created_at timestamptz not null default now()
);
```

## Estrategia recomendada cuando se implemente

- **Capacitor Network plugin** para detectar conectividad
- **Optimistic updates** (ya los tenemos en HabitsStore y TasksStore) como base
- **sync_queue** para persistir operaciones pendientes en caso de fallo de red
- **Supabase Realtime** para invalidar cache cuando llegan cambios del server

## Decisión previa necesaria

Antes de implementar: definir si la app va **offline-first** (funciona sin conexión y sincroniza al reconectar) o **online-first con retry** (falla gracefully y reintenta). Son arquitecturas distintas.
