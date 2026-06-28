import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { UserRole } from '../models/models';

/**
 * Guard that requires authentication and (optionally) one of the given roles.
 * Drivers are redirected to /driver; staff to their dashboard.
 */
export function authGuard(allowedRoles?: UserRole[]): {
  canActivate: CanActivateFn;
  canActivateChild: CanActivateChildFn;
} {
  const canActivate: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    if (!auth.isAuthenticated()) {
      router.navigate(['/login']);
      return false;
    }

    if (allowedRoles && !auth.hasRole(...allowedRoles)) {
      // Send the user to their rightful area instead of a blank page.
      if (auth.role() === 'Driver') {
        router.navigate(['/driver']);
      } else {
        router.navigate(['/app/dashboard']);
      }
      return false;
    }

    return true;
  };

  return {
    canActivate,
    canActivateChild: canActivate,
  };
}
