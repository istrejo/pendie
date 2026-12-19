import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PomodoroStore } from '../../store/pomodoro.store';

/** The session lives in memory, so a reload on its screen has nothing to show. */
export const activeSessionGuard: CanActivateFn = () =>
  inject(PomodoroStore).isActive() ? true : inject(Router).createUrlTree(['/tabs/pomodoro']);
