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
import { PagedResult, PaginationQuery, TripListDto } from '../../../core/models/models';
import { formatDateTime, formatDistance, formatDuration } from '../../../core/format.util';

@Component({
  selector: 'app-trips',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent, PaginationComponent, PageHeaderComponent, EmptyStateComponent, SkeletonRowsComponent],
  templateUrl: './trips.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TripsPage {
  private api = inject(ApiService);
  protected i18n = inject(I18nService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);

  protected readonly formatDistance = formatDistance;
  protected readonly formatDuration = formatDuration;
  protected readonly formatDateTime = formatDateTime;

  protected result = signal<PagedResult<TripListDto> | null>(null);
  protected loading = signal(true);
  protected query = signal<PaginationQuery>({ page: 1, pageSize: 10 });

  constructor() {
    this.load();
  }

  protected tripStats(): string {
    const r = this.result();
    return r ? `${r.totalCount} ${this.i18n.translate('nav.trips').toLowerCase()}` : '';
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.result.set(await this.api.trips(this.query()));
    } finally {
      this.loading.set(false);
    }
  }

  protected onPage(page: number): void {
    this.query.update((q) => ({ ...q, page }));
    this.load();
  }

  protected async start(t: TripListDto): Promise<void> {
    const ok = await this.confirm.open({
      title: 'Start trip?',
      message: `Activate trip for ${t.vehiclePlateNumber} with ${t.driverName}.`,
      confirmLabel: 'Start',
    });
    if (!ok) return;
    await this.api.startTrip(t.id);
    this.toast.success('Trip started');
    this.load();
  }

  protected async complete(t: TripListDto): Promise<void> {
    const ok = await this.confirm.open({
      title: 'Complete trip?',
      message: `Mark the trip for ${t.vehiclePlateNumber} as completed.`,
      confirmLabel: 'Complete',
    });
    if (!ok) return;
    await this.api.completeTrip(t.id);
    this.toast.success('Trip completed');
    this.load();
  }
}
