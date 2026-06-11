# Create Task Sheet — Implementation Plan

> **Stitch screens**
> — Light `b94d7ebd3b2a418d8d1defd224d9b10b` / Dark `38c7e02313004085ad4f445aa7343ba6`
> — Project `2673083030812216083`

---

## Overview

Bottom sheet overlay (50 vh) that lets the user create a task from the Today View. Opens when the "Add task" button in `TasksSectionComponent` is tapped. On save, calls `TasksStore.createTask()` and dismisses. Subtasks are created as separate DB rows with `parent_id` pointing to the new task.

---

## Design Reference

### Visual structure

```
┌─────────────────────────────────┐
│         ━━━ (drag handle)        │  shrink-0
│  New Task                [Save] │  shrink-0
├─────────────────────────────────┤
│  Task Title ___________________  │
│                                  │
│  Add note...                     │  flex-1 / scrollable
│                                  │
│  [📅 Today]  [🔄 Frequency]      │
│                                  │
│  ≡ Subtasks                      │
│    + Add subtask                 │
└─────────────────────────────────┘
```

### Key design specs (from Stitch HTML)

| Element | Spec |
|---|---|
| Sheet height | `50vh` |
| Sheet top radius | `24px` |
| Enter animation | `slideUp 0.3s cubic-bezier(0.2, 0, 0, 1)` |
| Drag handle | `48×6px`, `bg-outline-variant`, `rounded-full` |
| Title | `font-headline-md` (20px/28px, weight 600) |
| Save button | Primary filled, `rounded-full`, `px-4 py-2` |
| Title input | Border-bottom only (`border-outline-variant`), `headline-md` size, no bg |
| Note textarea | `surface-container-lowest` bg, border, `rounded-lg`, 2 rows |
| Meta chips | `rounded-full`, `border-outline-variant`, `label-md`, icon left |
| Sheet shadow | `0px -10px 25px -5px rgba(0,0,0,0.15)` |

---

## Component Architecture

The sheet is opened via `ModalController` as a proper Ionic modal with gesture-based breakpoints — not a raw CSS absolute div. This gives native swipe-to-dismiss for free on iOS/Android.

```
TasksSectionComponent
└── (ModalController.create) → CreateTaskSheetComponent  ← new
                                  ├── FormGroup (Reactive Forms)
                                  └── (TasksStore.createTask)
```

**File path:** `src/app/pages/today/components/create-task-sheet/`

---

## Form Model

```typescript
interface CreateTaskForm {
  title:       string;              // required
  description: string;              // optional
  due_date:    string | null;       // ISO date string (YYYY-MM-DD) or null
  priority:    'high' | 'medium' | 'low';  // default 'medium' — no UI chip yet (see §Deferred)
  tag:         string;              // optional — no UI chip yet (see §Deferred)
  subtasks:    { title: string }[]; // FormArray — each creates a DB row with parent_id
}
```

Maps to `CreateTaskDto` already defined in `tasks.service.ts`:
```typescript
Pick<TablesInsert<'tasks'>, 'title' | 'description' | 'priority' | 'due_date' | 'tag'>
```

---

## DB Impact

No new migrations needed. All fields already exist on the `tasks` table:

| Field | DB column | Notes |
|---|---|---|
| Title | `title` | Required — disable Save if empty |
| Note | `description` | Nullable |
| Due date | `due_date` | Nullable ISO string — "Today" chip auto-fills today's date |
| Priority | `priority` | Default `medium` — UI hidden for now |
| Tag | `tag` | Nullable — UI hidden for now |
| Subtasks | `parent_id` | Created after parent; each is a separate `tasks` row |

---

## Design Token Mapping

| Stitch Tailwind class | Angular SCSS var |
|---|---|
| `bg-surface` | `var(--color-surface)` |
| `bg-surface-container-lowest` | `var(--color-surface-container-lowest)` |
| `text-on-surface` | `var(--color-on-surface)` |
| `text-on-surface-variant` | `var(--color-on-surface-variant)` |
| `border-outline-variant` | `var(--color-outline-variant)` |
| `focus:border-primary` | `var(--ion-color-primary)` |
| `bg-primary` / `text-on-primary` | `var(--ion-color-primary)` / `var(--ion-color-primary-contrast)` |
| `rounded-t-[24px]` | `border-radius: 24px 24px 0 0` |

---

## Implementation Tasks

### Task 1 — `CreateTaskSheetComponent` scaffold

Create files:
- `create-task-sheet.component.ts`
- `create-task-sheet.component.html`
- `create-task-sheet.component.scss`

Checklist:
- `standalone: true`, `ChangeDetectionStrategy.OnPush`
- `inject(ModalController)` for dismiss
- `inject(TasksStore)` for create
- Build `FormGroup` with `title` (required), `description`, `due_date`, `priority` (default `'medium'`), `tag`, `subtasks` (`FormArray`)
- Import `ReactiveFormsModule`, `IonIcon`, `IonButton` (if used)
- Register icons: `addIcons({ calendarTodayOutline, repeatOutline, formatListBulletedOutline, addOutline })`

### Task 2 — Sheet HTML

Structure per design:
1. Drag handle `div`
2. Header row: `<h2>New Task</h2>` + Save `<button>` (disabled when `title` empty)
3. Scrollable content `div`:
   a. Title `<input>` — bound to `form.controls.title`, border-bottom only
   b. Note `<textarea>` — bound to `form.controls.description`, 2 rows
   c. Chips row:
      - "Today" chip — clicking sets `due_date` to today's ISO string; active state when `due_date` is set
      - "Frequency" chip — disabled/hidden (deferred)
   d. Subtasks section:
      - Section label with icon
      - `@for (ctrl of subtasks.controls; track i)` renders each inline input
      - "Add subtask" button appends new `FormControl` to the `FormArray`

### Task 3 — Sheet SCSS

```scss
:host {
  display: flex;
  flex-direction: column;
  height: 50vh;
  background: var(--color-surface);
  border-radius: 24px 24px 0 0;
  padding-bottom: 72px; // clear tab bar
}

.drag-handle { ... }
.sheet-header { ... }
.sheet-content { flex: 1; overflow-y: auto; }
.title-input { border: none; border-bottom: 1px solid var(--color-outline-variant); ... }
.note-textarea { background: var(--color-surface-container-lowest); ... }
.meta-chip { border: 1px solid var(--color-outline-variant); border-radius: 9999px; ... }
.meta-chip.active { background: var(--ion-color-primary); color: var(--ion-color-primary-contrast); }
```

### Task 4 — Save logic

```typescript
async save() {
  if (this.form.invalid) return;
  const { subtasks, ...dto } = this.form.value;
  const task = await this.store.createTask(dto);          // creates parent
  // create subtasks sequentially
  for (const sub of subtasks.filter(s => s.title?.trim())) {
    await this.tasksService.createTask({ title: sub.title, parent_id: task.id });
  }
  await this.modal.dismiss(task, 'confirm');
}
```

> **Note:** `TasksStore.createTask` currently returns `void`. Either:
> - (preferred) Change return type to `Promise<Task>` so we can chain `parent_id`
> - Or call `TasksService.createTask` directly from the sheet for subtask creation

### Task 5 — Wire trigger in `TasksSectionComponent`

1. Inject `ModalController`
2. Add `openCreateSheet()` method:
   ```typescript
   async openCreateSheet() {
     const modal = await this.modal.create({
       component: CreateTaskSheetComponent,
       initialBreakpoint: 0.5,
       breakpoints: [0, 0.5, 1],
       handle: false,        // we render our own drag handle
       cssClass: 'create-task-sheet-modal',
     });
     await modal.present();
     const { data, role } = await modal.onWillDismiss();
     if (role === 'confirm') {
       await this.store.loadTasksForDate(this.store.selectedDate());
     }
   }
   ```
3. Bind `"Add task"` button `(click)` to `openCreateSheet()`

### Task 6 — Modal global styles

In `global.scss` (modal backdrop + sheet sizing):
```scss
.create-task-sheet-modal {
  --height: 50vh;
  --border-radius: 24px 24px 0 0;
  --box-shadow: 0px -10px 25px -5px rgba(0, 0, 0, 0.15);
  align-items: flex-end;
}
```

---

## Deferred (not in this plan)

| Feature | Reason |
|---|---|
| Frequency / Recurrence chip | No DB column for recurrence rule |
| Priority chip UI | No design spec; exists in DB as `priority` default `medium` |
| Tag/Category chip UI | No design spec; exists in DB as `tag` nullable |
| Due date picker (full datepicker) | "Today" chip covers MVP; picker is Phase 2 |
| Edit existing task | Separate sheet/screen |

---

## Tests

### `create-task-sheet.component.spec.ts`

**Setup:**
```typescript
let component: CreateTaskSheetComponent;
let fixture: ComponentFixture<CreateTaskSheetComponent>;
let storeSpy: jasmine.SpyObj<TasksStore>;     // spy on createTask
let serviceSpy: jasmine.SpyObj<TasksService>; // spy on createTask (for subtasks)
let modalSpy: jasmine.SpyObj<ModalController>;
```

Use `TestBed.overrideProvider` to inject spies. `storeSpy.createTask` returns a resolved `Task`.

**Cases:**

| # | Description | Assert |
|---|---|---|
| 1 | Form initializes with empty title and priority `'medium'` | `form.value.title === ''`, `form.value.priority === 'medium'` |
| 2 | Save button disabled when title is empty | `saveBtn.disabled === true` |
| 3 | Save button enabled when title has value | set `title = 'Buy milk'` → `saveBtn.disabled === false` |
| 4 | "Today" chip sets `due_date` to today's ISO date string | click chip → `form.value.due_date === '2026-06-11'` |
| 5 | "Today" chip clicked twice clears `due_date` (toggle) | click twice → `form.value.due_date === null` |
| 6 | "Add subtask" appends new control to `subtasks` FormArray | click → `subtasks.length === 1` |
| 7 | `save()` is no-op when title empty | call `save()` → `storeSpy.createTask` not called |
| 8 | `save()` calls `store.createTask` with correct DTO | title + description + due_date + priority + tag |
| 9 | `save()` calls `modal.dismiss(task, 'confirm')` on success | verify dismiss args |
| 10 | `save()` creates subtask rows with `parent_id` after parent | `serviceSpy.createTask` called once per non-empty subtask with `parent_id` set |
| 11 | `save()` skips blank subtask entries | empty string subtask → `serviceSpy.createTask` NOT called for it |

### `tasks-section.component.spec.ts` (additions)

| # | Description | Assert |
|---|---|---|
| 12 | "Add task" button click calls `openCreateSheet()` | `modalSpy.create` called with `component: CreateTaskSheetComponent` |
| 13 | After modal dismisses with `role === 'confirm'`, calls `store.loadTasksForDate(selectedDate)` | verify store method called |
| 14 | After modal dismisses with any other role, does NOT reload | `store.loadTasksForDate` not called |

### Test file location

```
src/app/pages/today/components/create-task-sheet/create-task-sheet.component.spec.ts  ← new
src/app/pages/today/components/tasks-section/tasks-section.component.spec.ts          ← new
```

---

## Files Touched

| File | Change |
|---|---|
| `today/components/create-task-sheet/create-task-sheet.component.ts` | **NEW** |
| `today/components/create-task-sheet/create-task-sheet.component.html` | **NEW** |
| `today/components/create-task-sheet/create-task-sheet.component.scss` | **NEW** |
| `today/components/tasks-section/tasks-section.component.ts` | Add `openCreateSheet()` + `ModalController` |
| `today/components/tasks-section/tasks-section.component.html` | Bind `(click)` on "Add task" button |
| `store/tasks.store.ts` | Change `createTask` return type to `Promise<Task>` |
| `global.scss` | Add `.create-task-sheet-modal` CSS class |
| `today/components/create-task-sheet/create-task-sheet.component.spec.ts` | **NEW** — 11 unit tests |
| `today/components/tasks-section/tasks-section.component.spec.ts` | **NEW** — 3 integration tests |
