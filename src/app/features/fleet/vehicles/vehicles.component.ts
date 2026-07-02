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
  VehicleListDto,
} from '../../../core/models/models';
import { formatRelative, formatSpeed } from '../../../core/format.util';

@Component({
  selector: 'app-vehicles',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent, PaginationComponent, PageHeaderComponent, EmptyStateComponent, SkeletonRowsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './vehicles.component.html',
})
export class VehiclesPage {
  protected api = inject(ApiService);
  protected i18n = inject(I18nService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);

  protected readonly formatSpeed = formatSpeed;
  protected readonly formatRelative = formatRelative;

  protected result = signal<PagedResult<VehicleListDto> | null>(null);
  protected loading = signal(true);
  protected query = signal<PaginationQuery>({ page: 1, pageSize: 10 });
  protected activeStatus = signal<string>('');

  protected statusFilters = [
    { value: '', label: 'All' },
    { value: 'InTransit', label: 'InTransit' },
    { value: 'Idle', label: 'Idle' },
    { value: 'Delayed', label: 'Delayed' },
  ];

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.load();
    this.statusFilters = this.statusFilters.map((s) => ({
      value: s.value,
      label: s.value === '' ? this.i18n.translate('common.all') : this.i18n.translate('status.' + s.value),
    }));
  }

  protected fleetStats(): string {
    const r = this.result();
    return r ? `${r.totalCount} ${this.i18n.translate('nav.vehicles').toLowerCase()}` : '';
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    try {
      const q = { ...this.query() };
      if (this.activeStatus()) {
        q.search = q.search ? `${q.search}` : q.search;
      }
      this.result.set(await this.api.vehicles(q));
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
    this.load();
  }

  protected onPage(page: number): void {
    this.query.update((q) => ({ ...q, page }));
    this.load();
  }

  protected async remove(v: VehicleListDto): Promise<void> {
    const ok = await this.confirm.open({
      title: 'Delete vehicle?',
      message: `This will permanently remove ${v.plateNumber} (${v.model}).`,
      tone: 'danger',
      confirmLabel: this.i18n.translate('common.delete'),
    });
    if (!ok) return;
    await this.api.deleteVehicle(v.id);
    this.toast.success('Vehicle deleted');
    this.load();
  }
}
