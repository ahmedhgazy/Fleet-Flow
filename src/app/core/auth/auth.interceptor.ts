import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

/**
 * Attaches the JWT bearer token to every API request.
 * The backend TenantResolutionMiddleware reads `tenant_id` from the JWT,
 * so no manual tenant header is required for authenticated requests.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.accessToken;

  // Only attach to same-origin/api calls; never to external map tile requests.
  const isApiCall = req.url.startsWith('/api/') || req.url.includes('/api/');

  if (token && isApiCall) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(req);
};
