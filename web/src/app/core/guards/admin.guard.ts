import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

interface CurrentUserRole {
  role?: string | null;
}

export const adminGuard: CanMatchFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isLoggedIn()) {
    return router.createUrlTree(['/login']);
  }

  return authService.getMe().pipe(
    map((user: CurrentUserRole) => {
      const role = typeof user?.role === 'string' ? user.role.toUpperCase() : '';
      return role === 'ADMIN' ? true : router.createUrlTree(['/compte']);
    }),
    catchError(() => of(router.createUrlTree(['/login'])))
  );
};