import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  computed,
  inject,
  input,
} from '@angular/core';
import { PagedResult } from '../../../core/models/models';
import { I18nService } from '../../../core/i18n/i18n.service';

@Component({
  selector: 'app-pagination',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pagination.component.html',
})
export class PaginationComponent<T> {
  protected i18n = inject(I18nService);
  readonly result = input.required<PagedResult<T>>();
  @Output() pageChange = new EventEmitter<number>();

  protected pages = computed<number[]>(() => {
    const r = this.result();
    const from = Math.max(1, r.page - 1);
    const to = Math.min(r.totalPages, r.page + 1);
    const out: number[] = [];
    for (let i = from; i <= to; i++) out.push(i);
    return out;
  });

  protected go(p: number): void {
    if (p < 1 || p > this.result().totalPages || p === this.result().page) return;
    this.pageChange.emit(p);
  }
}
