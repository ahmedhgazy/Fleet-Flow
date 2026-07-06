import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ToastService } from '../toast/toast.service';
import { LoadingService } from './loading.service';

/**
 * Centralized error handling: surfaces user-friendly toasts, logs the user out
 * on 401, and rethrows a normalized error for component-level handling.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const auth = inject(AuthService);
  const loading = inject(LoadingService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      loading.stop();

      // 401 on API calls → force re-authentication.
      if (err.status === 401 && (req.url.includes('/api/'))) {
        auth.logout();
        toast.error('Your session has expired. Please sign in again.');
        return throwError(() => err);
      }

      const message = extractMessage(err);
      if (message) toast.error(message);
      return throwError(() => err);
    })
  );
};

function extractMessage(err: HttpErrorResponse): string | null {
  if (err.status === 0) {
    return 'Unable to reach the server. Check your connection.';
  }
  const body = err.error;
  if (typeof body === 'string' && body.trim()) {
    try {
      const parsed = JSON.parse(body);
      return parsed.message ?? parsed.title ?? parsed.detail ?? body;
    } catch {
      return body;
    }
  }
  if (body?.message) return body.message;
  if (body?.title) return body.title;
  if (body?.detail) return body.detail;
  if (body?.errors) {
    // Validation problem details
    const first = Array.isArray(body.errors) ? body.errors[0] : Object.values(body.errors)[0];
    if (Array.isArray(first)) return first[0];
    if (typeof first === 'string') return first;
  }
  if (err.status >= 500) return 'A server error occurred. Please try again.';
  return null;
}
