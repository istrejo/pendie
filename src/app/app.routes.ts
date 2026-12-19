import { Routes } from '@angular/router';
import { authGuard, noAuthGuard } from './core/guards/auth.guard';
import { activeSessionGuard } from './core/guards/active-session.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    canActivate: [noAuthGuard],
    loadComponent: () => import('./pages/auth/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'signup',
    canActivate: [noAuthGuard],
    loadComponent: () => import('./pages/auth/signup/signup.page').then((m) => m.SignupPage),
  },
  {
    path: 'confirm',
    loadComponent: () => import('./pages/auth/confirm/confirm.page').then((m) => m.ConfirmPage),
  },
  {
    path: 'forgot-password',
    canActivate: [noAuthGuard],
    loadComponent: () =>
      import('./pages/auth/forgot-password/forgot-password.page').then(
        (m) => m.ForgotPasswordPage
      ),
  },
  {
    // Outside the tabs on purpose: a session fills the whole screen
    path: 'focus',
    canActivate: [authGuard, activeSessionGuard],
    loadComponent: () =>
      import('./pages/pomodoro/session/focus-session.page').then((m) => m.FocusSessionPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadChildren: () => import('./pages/tabs/tabs.routes').then((m) => m.routes),
  },
  {
    path: '**',
    redirectTo: '/login',
  },
];
