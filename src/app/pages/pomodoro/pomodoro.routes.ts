import { Routes } from '@angular/router';

export const POMODORO_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pomodoro.page').then((m) => m.PomodoroPage),
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./settings/pomodoro-settings.page').then((m) => m.PomodoroSettingsPage),
  },
];
