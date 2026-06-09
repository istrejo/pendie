import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { computed } from '@angular/core';
import { Tables } from '../shared/types/database.types';

type Task = Tables<'tasks'>;

export interface TaskViewModel extends Task {
  tag: string | null;
}

interface TasksState {
  tasks: TaskViewModel[];
  isLoading: boolean;
  error: string | null;
}

const mockTasks: TaskViewModel[] = [
  {
    id: '1',
    title: 'Finalize Q3 OKRs',
    is_completed: false,
    priority: 'high',
    tag: 'Work',
    description: null,
    due_date: null,
    completed_at: null,
    parent_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    user_id: 'mock',
  },
  {
    id: '2',
    title: 'Review PR #402',
    is_completed: false,
    priority: 'medium',
    tag: null,
    description: 'Check the new API endpoint implementation.',
    due_date: null,
    completed_at: null,
    parent_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    user_id: 'mock',
  },
  {
    id: '3',
    title: 'Send weekly report',
    is_completed: true,
    priority: 'low',
    tag: null,
    description: null,
    due_date: null,
    completed_at: new Date().toISOString(),
    parent_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    user_id: 'mock',
  },
  {
    id: '4',
    title: 'Book dentist appointment',
    is_completed: false,
    priority: 'low',
    tag: 'Personal',
    description: null,
    due_date: null,
    completed_at: null,
    parent_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    user_id: 'mock',
  },
];

const initialState: TasksState = {
  tasks: mockTasks,
  isLoading: false,
  error: null,
};

export const TasksStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    todayTasks: computed<TaskViewModel[]>(() => store.tasks()),
  })),
  withMethods((store) => ({
    toggleTaskCompletion(id: string): void {
      patchState(store, {
        tasks: store.tasks().map((task) =>
          task.id === id ? { ...task, is_completed: !task.is_completed } : task
        ),
      });
    },
  }))
);
