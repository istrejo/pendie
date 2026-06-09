import { signalStore, withState } from '@ngrx/signals';
import { Session, User } from '@supabase/supabase-js';

interface AuthState {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
}

const initialState: AuthState = {
  session: null,
  user: null,
  isLoading: true,
};

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialState)
);
