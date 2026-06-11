import { inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { computed } from '@angular/core';
import { TasksService, CreateTaskDto } from '../core/services/tasks/tasks.service';
import { Tables } from '../shared/types/database.types';

type Task = Tables<'tasks'>;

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
      patchState(store, { isLoading: true, error: null, selectedDate: date });
      try {
        const tasks = await tasksService.getTasksForDate(date);
        patchState(store, { tasks, isLoading: false });
      } catch (e) {
        patchState(store, { error: String(e), isLoading: false });
      }
    },

    async toggleTaskCompletion(taskId: string): Promise<void> {
      const current = store.tasks().find((t) => t.id === taskId);
      if (!current) return;

      patchState(store, {
        tasks: sortTasks(store.tasks().map((t) =>
          t.id === taskId ? { ...t, is_completed: !t.is_completed } : t
        )),
      });

      try {
        await tasksService.toggleCompletion(taskId, current.is_completed);
      } catch {
        patchState(store, {
          tasks: sortTasks(store.tasks().map((t) =>
            t.id === taskId ? { ...t, is_completed: current.is_completed } : t
          )),
        });
      }
    },

    async updateTask(id: string, dto: Partial<CreateTaskDto>): Promise<void> {
      patchState(store, { isCreating: true });
      try {
        const updated = await tasksService.updateTask(id, dto);
        patchState(store, {
          tasks: store.tasks().map((t) => (t.id === id ? updated : t)),
          isCreating: false,
        });
      } catch (e) {
        patchState(store, { isCreating: false, error: String(e) });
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
        patchState(store, { isCreating: false, error: String(e) });
        throw e;
      }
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
