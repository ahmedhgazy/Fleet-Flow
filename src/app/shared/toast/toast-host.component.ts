import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../core/toast/toast.service';
import { I18nService } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-toast-host',
  standalone: true,
  templateUrl: './toast-host.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastHost {
  protected toast = inject(ToastService);
  protected i18n = inject(I18nService);

  protected tone(type: string): string {
    switch (type) {
      case 'success':
        return 'bg-emerald-50/95 border-emerald-200 text-emerald-800 dark:bg-emerald-950/90 dark:border-emerald-800 dark:text-emerald-200';
      case 'error':
        return 'bg-red-50/95 border-red-200 text-red-800 dark:bg-red-950/90 dark:border-red-800 dark:text-red-200';
      case 'warning':
        return 'bg-amber-50/95 border-amber-200 text-amber-800 dark:bg-amber-950/90 dark:border-amber-800 dark:text-amber-200';
      default:
        return 'bg-white/95 border-slate-200 text-slate-800 dark:bg-slate-900/95 dark:border-slate-700 dark:text-slate-100';
    }
  }

  protected icon(type: string): string {
    const common = 'width:18px;height:18px;viewBox="0 0 24 24";fill:none;stroke="currentColor";stroke-width="2.2";stroke-linecap="round";stroke-linejoin="round"';
    switch (type) {
      case 'success':
        return `<svg ${common}><path d="M20 6 9 17l-5-5"/></svg>`;
      case 'error':
        return `<svg ${common}><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>`;
      case 'warning':
        return `<svg ${common}><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/></svg>`;
      default:
        return `<svg ${common}><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>`;
    }
  }
}
