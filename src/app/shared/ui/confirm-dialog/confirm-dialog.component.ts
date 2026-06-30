import {
  ChangeDetectionStrategy,
  Component,
  Injectable,
  computed,
  inject,
  signal,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private pending = signal<{ opts: ConfirmOptions; resolve: (v: boolean) => void } | null>(null);
  readonly current = computed(() => this.pending()?.opts ?? null);

  open(opts: ConfirmOptions): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      this.pending.set({ opts, resolve });
    });
  }

  resolve(value: boolean): void {
    const p = this.pending();
    p?.resolve(value);
    this.pending.set(null);
  }
}

@Component({
  selector: 'app-confirm-host',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './confirm-dialog.component.html',
})
export class ConfirmHostComponent {
  protected svc = inject(ConfirmService);
  protected i18n = inject(I18nService);
}
