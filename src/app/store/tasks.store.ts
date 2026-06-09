import { signalStore, withState } from '@ngrx/signals';
import { Tables } from '../shared/types/database.types';

type Task = Tables<'tasks'>;

interface TasksState {
  tasks: Task[];
  isLoading: boolean;
  error: string | null;
}

const initialState: TasksState = {
  tasks: [],
  isLoading: false,
  error: null,
};

export const TasksStore = signalStore(
  { providedIn: 'root' },
  withState(initialState)
);
