import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { shipmentStatusStyle, tripStatusStyle, vehicleStatusStyle } from '../../../core/status.util';
import { I18nService } from '../../../core/i18n/i18n.service';

export type BadgeKind = 'vehicle' | 'shipment' | 'trip';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './status-badge.component.html',
})
export class StatusBadgeComponent {
  private i18n = inject(I18nService);

  readonly status = input.required<string>();
  readonly kind = input<BadgeKind>('vehicle');

  protected style = computed(() => {
    const s = this.status();
    switch (this.kind()) {
      case 'shipment':
        return shipmentStatusStyle(s);
      case 'trip':
        return tripStatusStyle(s);
      default:
        return vehicleStatusStyle(s);
    }
  });

  protected label = computed(() => this.i18n.translate(`status.${this.status()}`));
}
