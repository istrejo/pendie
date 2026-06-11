# Plan: Drag-and-Drop Task Reordering

## Context
Tasks currently sort by priority (automatic). User wants to manually reorder tasks by dragging — e.g., move "read" below "train" because that's their preferred execution order. Manual position overrides automatic priority sorting.

## Stack
Angular 20 zoneless standalone + Ionic 8 + NgRx Signals + Supabase + Capacitor (iOS/Android)

---

## Step-by-Step

### 1. Install CDK
```bash
npm install @angular/cdk
```

---

### 2. DB Migration
Via Supabase MCP `apply_migration` — project `nvpkgrqfzrcwgigztymp`:

```sql
ALTER TABLE tasks ADD COLUMN position INTEGER;

WITH ordered AS (
  SELECT id,
         ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at ASC) - 1 AS rn
  FROM tasks
)
UPDATE tasks SET position = ordered.rn FROM ordered WHERE tasks.id = ordered.id;
```

Then regenerate types via Supabase MCP `generate_typescript_types` and paste into:
`src/app/shared/types/database.types.ts`

---

### 3. `src/app/app.config.ts`
Add `provideAnimations()` — required by CDK:

```typescript
import { provideAnimations } from '@angular/platform-browser/animations';

providers: [
  provideZonelessChangeDetection(),
  provideAnimations(),   // add this
  ...
]
```

---

### 4. `src/app/core/services/tasks/tasks.service.ts`

**a) Add `'position'` to `CreateTaskDto` Pick:**
```typescript
export type CreateTaskDto = Pick<
  TablesInsert<'tasks'>,
  'title' | 'description' | 'priority' | 'due_date' | 'tag' | 'parent_id' | 'category_id' | 'position'
>;
```

**b) Update `getTasksForDate` sort comparator** (position-first, nulls last):
```typescript
const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

return combined.sort((a, b) => {
  if (a.is_completed !== b.is_completed) return a.is_completed ? 1 : -1;
  const posA = a.position ?? Infinity;
  const posB = b.position ?? Infinity;
  if (posA !== posB) return posA - posB;
  return (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1);
});
```

**c) Add `reorderTasks` method** (single upsert request):
```typescript
async reorderTasks(updates: Array<{ id: string; position: number }>): Promise<void> {
  const { error } = await supabase
    .from('tasks')
    .upsert(
      updates.map(u => ({ id: u.id, position: u.position, user_id: this.userId })),
      { onConflict: 'id' }
    );
  if (error) throw error;
}
```

---

### 5. `src/app/store/tasks.store.ts`

**a) Update `sortTasks` function** (same comparator as service):
```typescript
const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.is_completed !== b.is_completed) return a.is_completed ? 1 : -1;
    const posA = a.position ?? Infinity;
    const posB = b.position ?? Infinity;
    if (posA !== posB) return posA - posB;
    return (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1);
  });
}
```

**b) Update `createTask`** — assign position before insert:
```typescript
async createTask(dto: CreateTaskDto): Promise<Task> {
  patchState(store, { isCreating: true });
  try {
    const nextPosition = store.tasks().filter(t => !t.is_completed).length;
    const task = await tasksService.createTask({ ...dto, position: nextPosition });
    patchState(store, { tasks: sortTasks([...store.tasks(), task]), isCreating: false });
    return task;
  } catch (e) {
    patchState(store, { isCreating: false, error: String(e) });
    throw e;
  }
}
```

**c) Add `reorderTasks` method**:
```typescript
async reorderTasks(reorderedTasks: Task[]): Promise<void> {
  // Optimistic update
  patchState(store, { tasks: reorderedTasks });
  const updates = reorderedTasks.map((t, i) => ({ id: t.id, position: i }));
  try {
    await tasksService.reorderTasks(updates);
    patchState(store, {
      tasks: reorderedTasks.map((t, i) => ({ ...t, position: i })),
    });
  } catch (e) {
    // Rollback
    await this.loadTasksForDate(store.selectedDate());
    patchState(store, { error: String(e) });
  }
}
```

---

### 6. `src/app/pages/today/components/task-card/task-card.component.ts`

Add `draggable` input and `CdkDragHandle`:
```typescript
import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { reorderTwoOutline } from 'ionicons/icons';

draggable = input<boolean>(false);

// in constructor:
addIcons({ ..., reorderTwoOutline });

// in imports[]:
imports: [..., CdkDragHandle]
```

**`task-card.component.html`** — prepend before `<ion-checkbox>`:
```html
@if (draggable()) {
  <div class="drag-handle" cdkDragHandle>
    <ion-icon name="reorder-two-outline"></ion-icon>
  </div>
}
```

**`task-card.component.scss`** — add:
```scss
.drag-handle {
  cursor: grab;
  color: var(--color-outline);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  padding: 4px;
  touch-action: none; // CRITICAL for mobile — prevents scroll stealing touch
}
```

---

### 7. `src/app/pages/today/components/tasks-section/tasks-section.component.ts`

Add imports:
```typescript
import { CdkDropList, CdkDrag, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { signal } from '@angular/core';

// in imports[]:
imports: [..., CdkDropList, CdkDrag]
```

Add methods:
```typescript
isDragging = signal(false);

onDragStart(): void { this.isDragging.set(true); }
onDragEnd(): void { this.isDragging.set(false); }

onDrop(event: CdkDragDrop<TaskViewModel[]>): void {
  if (event.previousIndex === event.currentIndex) return;
  const tasks = [...this.store.todayTasks()];
  moveItemInArray(tasks, event.previousIndex, event.currentIndex);
  this.store.reorderTasks(tasks);
}
```

**`tasks-section.component.html`** — replace tasks-list div:
```html
<div
  class="tasks-list"
  [class.is-dragging]="isDragging()"
  cdkDropList
  (cdkDropListDropped)="onDrop($event)">
  @for (task of store.todayTasks(); track task.id) {
    <app-task-card
      cdkDrag
      [cdkDragDisabled]="task.is_completed"
      [draggable]="!task.is_completed"
      [task]="task"
      (toggled)="onToggle($event)"
      (selected)="onEdit($event)" />
  }
</div>
```

**`tasks-section.component.scss`** — add CDK styles:
```scss
.tasks-list.is-dragging {
  overflow: hidden; // prevents scroll fighting during drag on mobile
}

.cdk-drag-placeholder {
  background: var(--color-surface-container-low);
  border: 1px dashed var(--color-outline-variant);
  border-radius: 12px;
  opacity: 0.5;
}

.cdk-drag-preview {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  border-radius: 12px;
  opacity: 0.9;
}

.cdk-drop-list-dragging .cdk-drag:not(.cdk-drag-placeholder) {
  transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
}
```

---

### 8. `tasks-section.component.spec.ts`
- Add `CdkDropList`, `CdkDrag` to the TestBed imports
- Add `reorderTasks: jasmine.createSpy('reorderTasks')` to the store mock

---

## Behavior Notes
- **Completed tasks**: NOT draggable (`[cdkDragDisabled]="task.is_completed"`). No handle shown. Sink to bottom.
- **New tasks**: `position = uncompleted count` — appended after existing uncompleted tasks.
- **FLIP animation**: unchanged — runs on `onToggle`, not `onDrop`. CDK handles drag visual. No conflict.
- **Position is global**: reordering on any date changes position values globally (persists across date views).

---

## Verification
1. `npx tsc --noEmit` — 0 errors
2. Add 3 tasks → appear in creation order
3. Drag handle visible on uncompleted tasks, hidden on completed
4. Drag task to new position → smooth animation → release → new order persists
5. Toggle complete → FLIP animation still works
6. Reload app → order persists (from Supabase)
7. Completed tasks: no handle, cannot drag
