import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

/**
 * Lightweight signal-based toast queue. Components render via ToastHost.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private seq = 0;
  readonly toasts = signal<Toast[]>([]);

  show(message: string, type: ToastType = 'info', ttl = 4000): void {
    const id = ++this.seq;
    this.toasts.update((list) => [...list, { id, type, message }]);
    if (ttl > 0) setTimeout(() => this.dismiss(id), ttl);
  }

  success(message: string, ttl = 4000): void {
    this.show(message, 'success', ttl);
  }
  error(message: string, ttl = 6000): void {
    this.show(message, 'error', ttl);
  }
  info(message: string, ttl = 4000): void {
    this.show(message, 'info', ttl);
  }
  warning(message: string, ttl = 5000): void {
    this.show(message, 'warning', ttl);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
