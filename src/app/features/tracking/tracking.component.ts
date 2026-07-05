import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/http/api.service';
import { SignalRService } from '../../core/realtime/signalr.service';
import { MapService } from '../../core/map/map.service';
import { ThemeService } from '../../core/theme/theme.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { CustomerTrackingDto } from '../../core/models/models';
import { shipmentStatusStyle } from '../../core/status.util';

@Component({
  selector: 'app-tracking-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tracking.component.html',
})
export class TrackingPage implements OnDestroy {
  private api = inject(ApiService);
  private realtime = inject(SignalRService);
  private mapSvc = inject(MapService);
  protected theme = inject(ThemeService);
  private route = inject(ActivatedRoute);
  protected i18n = inject(I18nService);

  private mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');

  protected tracking = signal<CustomerTrackingDto | null>(null);
  protected error = signal(false);

  protected readonly formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

  constructor() {
    const code = this.route.snapshot.paramMap.get('trackingCode');
    if (code) this.load(code);

    afterNextRender(() => {
      this.mapSvc.init(this.mapEl().nativeElement, this.theme.isDark());
    });

    effect(() => {
      const t = this.tracking();
      if (!t || !this.mapSvc.isReady) return;
      const positions = this.realtime.positions();
      const pos = t.vehicleId ? positions.get(t.vehicleId) : null;
      if (pos) {
        this.mapSvc.updateVehicleMarker({
          vehicleId: t.vehicleId!,
          latitude: pos.latitude,
          longitude: pos.longitude,
          speedKmh: pos.speedKmh,
          heading: pos.heading,
          status: 'InTransit',
          timestamp: pos.timestamp,
        });
      }
    });

  }

  private async load(code: string): Promise<void> {
    try {
      const t = await this.api.track(code);
      this.tracking.set(t);
      setTimeout(() => {
        if (!this.mapSvc.isReady) return;
        if (t.deliveryLatitude && t.deliveryLongitude) {
          this.mapSvc.addPointMarker(t.deliveryLatitude!, t.deliveryLongitude!, { kind: 'delivery', label: t.deliveryAddress });
        }
        if (t.vehicleLatitude && t.vehicleLongitude && t.vehicleId) {
          this.mapSvc.updateVehicleMarker({
            vehicleId: t.vehicleId,
            latitude: t.vehicleLatitude,
            longitude: t.vehicleLongitude,
            speedKmh: 0,
            heading: 0,
            status: 'InTransit',
            timestamp: new Date().toISOString(),
          });
          this.mapSvc.setView(t.vehicleLatitude, t.vehicleLongitude, 13);
        }
        this.joinLive(code, t.vehicleId);
      });
    } catch {
      this.error.set(true);
    }
  }

  private async joinLive(code: string, vehicleId: string | null): Promise<void> {
    try {
      await this.realtime.connect('');
      await this.realtime.joinShipmentTracking(code);
      if (vehicleId) await this.realtime.joinVehicleTracking(vehicleId);
    } catch {
    }
  }

  protected statusColor(status: string): string {
    return shipmentStatusStyle(status).hex;
  }

  ngOnDestroy(): void {
    this.mapSvc.remove();
    this.realtime.stop();
  }
}
