import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/http/api.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { ToastService } from '../../../core/toast/toast.service';
import { ConfirmService } from '../../../shared/ui/confirm-dialog/confirm-dialog.component';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';
import { ShipmentDto } from '../../../core/models/models';
import { formatDateTime, initials } from '../../../core/format.util';
import { SHIPMENT_PIPELINE } from '../../../core/status.util';

@Component({
  selector: 'app-shipment-detail',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent, PageHeaderComponent],
  templateUrl: './shipment-detail.component.html',
  styleUrls: ['./shipment-detail.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShipmentDetailPage {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);
  protected i18n = inject(I18nService);

  protected readonly formatDateTime = formatDateTime;
  protected readonly initials = initials;
  protected readonly pipeline = () => SHIPMENT_PIPELINE;

  protected shipment = signal<ShipmentDto | null>(null);

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.load(id);
  }

  private async load(id: string): Promise<void> {
    try {
      this.shipment.set(await this.api.shipment(id));
    } catch {
      this.toast.error('Shipment not found');
      this.router.navigate(['/app/shipments']);
    }
  }

  protected isDone(current: string, step: string): boolean {
    return SHIPMENT_PIPELINE.indexOf(step as never) < SHIPMENT_PIPELINE.indexOf(current as never);
  }

  protected async markDelivered(s: ShipmentDto): Promise<void> {
    const ok = await this.confirm.open({
      title: 'Mark as delivered?',
      message: `Confirm delivery of ${s.trackingCode} for ${s.customerName}.`,
      confirmLabel: 'Mark delivered',
      tone: 'primary',
    });
    if (!ok) return;
    const updated = await this.api.markShipmentDelivered(s.id);
    this.shipment.set(updated);
    this.toast.success('Shipment marked as delivered');
  }
}
