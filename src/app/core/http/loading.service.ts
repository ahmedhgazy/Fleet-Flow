import { Injectable, computed, signal } from '@angular/core';

/**
 * Tracks the number of in-flight HTTP requests to drive a top loading bar.
 * Robust to overlapping requests and guards against never-ending bars
 * via an auto-stop safety net.
 */
@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly count = signal(0);
  private safetyTimer: ReturnType<typeof setTimeout> | null = null;

  readonly isLoading = computed(() => this.count() > 0);

  start(): void {
    this.count.update((c) => c + 1);
    // Safety net: never let the bar hang.
    if (this.safetyTimer) clearTimeout(this.safetyTimer);
    this.safetyTimer = setTimeout(() => this.stop(), 30_000);
  }

  stop(): void {
    this.count.update((c) => Math.max(0, c - 1));
    if (this.safetyTimer) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
  }
}
