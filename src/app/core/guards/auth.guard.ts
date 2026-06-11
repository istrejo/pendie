import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';

export const authGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const session = await authService.getSession();
  return session ? true : router.createUrlTree(['/login']);
};

export const noAuthGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const session = await authService.getSession();
  return session ? router.createUrlTree(['/tabs/today']) : true;
};
