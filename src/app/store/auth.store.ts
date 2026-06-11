import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { Session, User } from '@supabase/supabase-js';
import { AuthService } from '../core/services/auth/auth.service';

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
  withState(initialState),
  withComputed((store) => ({
    isAuthenticated: computed(() => store.session() !== null),
    userId: computed(() => store.session()?.user.id ?? null),
  })),
  withMethods((store, authService = inject(AuthService)) => ({
    async loadSession(): Promise<void> {
      const session = await authService.getSession();
      patchState(store, { session, user: session?.user ?? null, isLoading: false });

      authService.onAuthStateChange(async (_event, updatedSession) => {
        patchState(store, {
          session: updatedSession,
          user: updatedSession?.user ?? null,
          isLoading: false,
        });
      });
    },

    async signOut(): Promise<void> {
      await authService.signOut();
      patchState(store, { session: null, user: null });
    },
  }))
);
