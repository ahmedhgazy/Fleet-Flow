import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from './loading.service';

/** Drives the top loading bar from request lifecycle. */
export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);
  // Skip background/polling-style calls from showing the global bar if needed.
  loading.start();
  return next(req).pipe(finalize(() => loading.stop()));
};
