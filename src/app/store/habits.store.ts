import { signalStore, withState } from '@ngrx/signals';
import { Tables } from '../shared/types/database.types';

type Habit = Tables<'habits'>;

interface HabitsState {
  habits: Habit[];
  isLoading: boolean;
  error: string | null;
}

const initialState: HabitsState = {
  habits: [],
  isLoading: false,
  error: null,
};

export const HabitsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState)
);
