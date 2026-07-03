import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/http/api.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { ToastService } from '../../../core/toast/toast.service';
import { ConfirmService } from '../../../shared/ui/confirm-dialog/confirm-dialog.component';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { SkeletonRowsComponent } from '../../../shared/ui/skeleton-rows/skeleton-rows.component';
import {
  PagedResult,
  PaginationQuery,
  ShipmentListDto,
  ShipmentStatus,
} from '../../../core/models/models';
import { formatDate } from '../../../core/format.util';
import { SHIPMENT_PIPELINE } from '../../../core/status.util';

@Component({
  selector: 'app-shipments',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent, PaginationComponent, PageHeaderComponent, EmptyStateComponent, SkeletonRowsComponent],
  templateUrl: './shipments.component.html',
  styleUrls: ['./shipments.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShipmentsPage {
  private api = inject(ApiService);
  protected i18n = inject(I18nService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);

  protected readonly formatDate = formatDate;
  protected readonly pipeline = () => SHIPMENT_PIPELINE;

  protected result = signal<PagedResult<ShipmentListDto> | null>(null);
  protected loading = signal(true);
  protected query = signal<PaginationQuery>({ page: 1, pageSize: 10 });
  protected activeStatus = signal<string>('');

  protected statusTabs = this.buildTabs();

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.load();
  }

  private buildTabs() {
    const base = [
      { value: '', label: this.i18n.translate('common.all') },
      ...SHIPMENT_PIPELINE.map((s) => ({ value: s, label: this.i18n.translate('status.' + s) })),
    ];
    return base;
  }

  protected shipmentStats(): string {
    const r = this.result();
    return r ? `${r.totalCount} ${this.i18n.translate('nav.shipments').toLowerCase()}` : '';
  }

  protected progress(status: string): number {
    return SHIPMENT_PIPELINE.indexOf(status as ShipmentStatus) + 1;
  }

  protected barColor(status: string): string {
    const colors: Record<string, string> = {
      Pending: 'bg-slate-400',
      PickedUp: 'bg-blue-500',
      InTransit: 'bg-amber-500',
      NearbyAlert: 'bg-violet-500',
      Delivered: 'bg-emerald-500',
    };
    return colors[status] ?? 'bg-slate-400';
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.result.set(
        await this.api.shipments(this.query(), this.activeStatus() || undefined)
      );
    } finally {
      this.loading.set(false);
    }
  }

  protected onSearch(e: Event): void {
    const value = (e.target as HTMLInputElement).value;
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.query.update((q) => ({ ...q, search: value, page: 1 }));
      this.load();
    }, 350);
  }

  protected setStatus(value: string): void {
    this.activeStatus.set(value);
    this.query.update((q) => ({ ...q, page: 1 }));
    this.load();
  }

  protected onPage(page: number): void {
    this.query.update((q) => ({ ...q, page }));
    this.load();
  }
}
