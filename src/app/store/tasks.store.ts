import { inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { computed } from '@angular/core';
import { TasksService, CreateTaskDto } from '../core/services/tasks/tasks.service';
import { Tables } from '../shared/types/database.types';

type Task = Tables<'tasks'>;

export type TaskViewModel = Task;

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
        const task = await tasksService.createTask(dto);
        patchState(store, { tasks: [...store.tasks(), task], isCreating: false });
        return task;
      } catch (e) {
        patchState(store, { isCreating: false, error: String(e) });
        throw e;
      }
    },
  }))
);
