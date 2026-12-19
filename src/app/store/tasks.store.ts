import { inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { computed } from '@angular/core';
import { TasksService, CreateTaskDto, Task } from '../core/services/tasks/tasks.service';

export type TaskViewModel = Task;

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

interface TasksState {
  tasks: Task[];
  selectedDate: Date;
  isLoading: boolean;
  isCreating: boolean;
  editingTask: Task | null;
  error: string | null;
}

const initialState: TasksState = {
  tasks: [],
  selectedDate: new Date(),
  isLoading: false,
  isCreating: false,
  editingTask: null,
  error: null,
};

export const TasksStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    todayTasks: computed<TaskViewModel[]>(() => store.tasks()),
  })),
  withMethods((store, tasksService = inject(TasksService)) => ({
    setEditingTask(task: Task | null): void {
      patchState(store, { editingTask: task });
    },

    async loadTasksForDate(date: Date): Promise<void> {
      const sameDay = store.selectedDate().toDateString() === date.toDateString();
      // Keep the list only if it belongs to this day; otherwise it would show another day's items
      patchState(store, { isLoading: true, error: null, selectedDate: date, tasks: sameDay ? store.tasks() : [] });
      try {
        const tasks = await tasksService.getTasksForDate(date);
        // A slower answer for a day the user already left must not replace the current one
        if (store.selectedDate() !== date) return;
        patchState(store, { tasks, isLoading: false });
      } catch (e) {
        if (store.selectedDate() !== date) return;
        patchState(store, { error: String(e), isLoading: false });
      }
    },

    async silentRefresh(date: Date): Promise<void> {
      try {
        const tasks = await tasksService.getTasksForDate(date);
        patchState(store, { tasks });
      } catch (e) {
        patchState(store, { error: String(e) });
      }
    },

    async toggleTaskCompletion(taskId: string): Promise<void> {
      const current = store.tasks().find((t) => t.id === taskId);
      if (!current) return;

      patchState(store, {
        tasks: store.tasks().map((t) =>
          t.id === taskId ? { ...t, is_completed: !t.is_completed } : t
        ),
      });

      try {
        await tasksService.toggleCompletion(taskId, current.is_completed);
      } catch {
        patchState(store, {
          tasks: store.tasks().map((t) =>
            t.id === taskId ? { ...t, is_completed: current.is_completed } : t
          ),
        });
      }
    },

    /** Also works when the loaded day no longer holds the task, e.g. a focus session that crossed midnight. */
    async completeTask(id: string, subtaskIds: string[]): Promise<void> {
      const task = store.tasks().find((t) => t.id === id);
      const pending = task
        ? [task, ...(task.subtasks ?? [])].filter((t) => !t.is_completed).map((t) => t.id)
        : [id, ...subtaskIds];
      const replace = (next: Task): void =>
        patchState(store, { tasks: store.tasks().map((t) => (t.id === id ? next : t)) });

      if (task) {
        replace({
          ...task,
          is_completed: true,
          subtasks: task.subtasks?.map((s) => ({ ...s, is_completed: true })),
        });
      }
      try {
        await Promise.all(pending.map((taskId) => tasksService.toggleCompletion(taskId, false)));
      } catch {
        if (task) replace(task);
      }
    },

    async toggleSubtaskCompletion(parentId: string, subtaskId: string, currentState: boolean): Promise<void> {
      patchState(store, {
        tasks: store.tasks().map((t) =>
          t.id === parentId
            ? { ...t, subtasks: (t.subtasks ?? []).map((s) => s.id === subtaskId ? { ...s, is_completed: !currentState } : s) }
            : t
        ),
      });

      try {
        await tasksService.toggleCompletion(subtaskId, currentState);
      } catch {
        patchState(store, {
          tasks: store.tasks().map((t) =>
            t.id === parentId
              ? { ...t, subtasks: (t.subtasks ?? []).map((s) => s.id === subtaskId ? { ...s, is_completed: currentState } : s) }
              : t
          ),
        });
      }
    },

    async setAllSubtasksCompletion(parentId: string, isCompleted: boolean): Promise<void> {
      const parent = store.tasks().find((t) => t.id === parentId);
      if (!parent?.subtasks?.length) return;

      const snapshot = parent.subtasks;

      patchState(store, {
        tasks: store.tasks().map((t) =>
          t.id === parentId
            ? { ...t, subtasks: snapshot.map((s) => ({ ...s, is_completed: isCompleted })) }
            : t
        ),
      });

      try {
        await Promise.all(
          snapshot
            .filter((s) => s.is_completed !== isCompleted)
            .map((s) => tasksService.toggleCompletion(s.id, s.is_completed))
        );
      } catch {
        patchState(store, {
          tasks: store.tasks().map((t) =>
            t.id === parentId ? { ...t, subtasks: snapshot } : t
          ),
        });
      }
    },

    async updateTask(id: string, dto: Partial<CreateTaskDto>): Promise<void> {
      patchState(store, { isCreating: true });
      try {
        const updated = await tasksService.updateTask(id, dto);
        patchState(store, {
          tasks: store.tasks().map((t) => (t.id === id ? { ...updated, subtasks: t.subtasks } : t)),
          isCreating: false,
        });
      } catch (e) {
        // Rethrown for the sheet to report; `error` is for a day that failed to load
        patchState(store, { isCreating: false });
        throw e;
      }
    },

    async createTask(dto: CreateTaskDto): Promise<Task> {
      patchState(store, { isCreating: true });
      try {
        const nextPosition = store.tasks().filter(t => !t.is_completed).length;
        const task = await tasksService.createTask({ ...dto, position: nextPosition });
        patchState(store, { tasks: sortTasks([...store.tasks(), task]), isCreating: false });
        return task;
      } catch (e) {
        // Rethrown for the sheet to report; `error` is for a day that failed to load
        patchState(store, { isCreating: false });
        throw e;
      }
    },

    async deleteTask(id: string): Promise<void> {
      const snapshot = store.tasks();
      patchState(store, { tasks: snapshot.filter(t => t.id !== id) });
      try {
        await tasksService.deleteTask(id);
      } catch (e) {
        patchState(store, { tasks: snapshot, error: String(e) });
      }
    },

    preserveDisplayOrder(orderedIds: string[]): void {
      const taskMap = new Map(store.tasks().map((t) => [t.id, t]));
      const ordered = orderedIds.filter((id) => taskMap.has(id)).map((id) => taskMap.get(id)!);
      const incoming = store.tasks().filter((t) => !orderedIds.includes(t.id));
      patchState(store, { tasks: [...ordered, ...incoming] });
    },

    async reorderTasks(reorderedTasks: Task[]): Promise<void> {
      const withPositions = reorderedTasks.map((t, i) => ({ ...t, position: i }));
      patchState(store, { tasks: withPositions });
      const updates = withPositions.map(t => ({ id: t.id, position: t.position! }));
      try {
        await tasksService.reorderTasks(updates);
      } catch (e) {
        try {
          const tasks = await tasksService.getTasksForDate(store.selectedDate());
          patchState(store, { tasks });
        } catch { /* ignore rollback failure */ }
        patchState(store, { error: String(e) });
      }
    },
  }))
);
