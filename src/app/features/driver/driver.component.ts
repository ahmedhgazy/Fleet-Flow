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
import { ApiService } from '../../core/http/api.service';
import { SignalRService } from '../../core/realtime/signalr.service';
import { MapService } from '../../core/map/map.service';
import { ThemeService } from '../../core/theme/theme.service';
import { AuthService } from '../../core/auth/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ToastService } from '../../core/toast/toast.service';
import { DriverDto, PagedResult, ShipmentListDto } from '../../core/models/models';

@Component({
  selector: 'app-driver',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './driver.component.html',
})
export class DriverPage implements OnDestroy {
  private api = inject(ApiService);
  private realtime = inject(SignalRService);
  private mapSvc = inject(MapService);
  protected theme = inject(ThemeService);
  protected auth = inject(AuthService);
  private toast = inject(ToastService);
  protected i18n = inject(I18nService);

  private mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');

  protected shipments = signal<ShipmentListDto[]>([]);
  protected loading = signal(true);
  protected busyId = signal<string | null>(null);
  protected gpsActive = signal(false);

  private watchId: number | null = null;
  private vehicleId: string | null = null;

  constructor() {
    this.load();

    afterNextRender(() => {
      this.mapSvc.init(this.mapEl().nativeElement, this.theme.isDark());
    });

  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const res: PagedResult<ShipmentListDto> = await this.api.shipments({ page: 1, pageSize: 50 });
      this.shipments.set(res.items);
      await this.resolveVehicle();
      const token = this.auth.accessToken;
      if (token) {
        try {
          await this.realtime.connect(token);
        } catch {
        }
      }
    } finally {
      this.loading.set(false);
    }
  }

  private async resolveVehicle(): Promise<void> {
    try {
      const drivers: PagedResult<DriverDto> = await this.api.drivers({ page: 1, pageSize: 50 });
      const me = drivers.items[0];
      if (me) {
        const vehicles = await this.api.vehicles({ page: 1, pageSize: 50, search: me.assignedVehiclePlate ?? '' });
        if (vehicles.items.length) this.vehicleId = vehicles.items[0].id;
      }
    } catch {
    }
  }

  protected async toggleGps(): Promise<void> {
    if (this.gpsActive()) {
      this.stopGps();
      return;
    }
    if (!('geolocation' in navigator)) {
      this.toast.error('Geolocation is not supported on this device');
      return;
    }
    this.watchId = navigator.geolocation.watchPosition(
      (pos) => this.reportPosition(pos),
      (err) => this.toast.error(`GPS error: ${err.message}`),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );
    this.gpsActive.set(true);
    this.toast.success('GPS reporting started');
  }

  private stopGps(): void {
    if (this.watchId != null) navigator.geolocation.clearWatch(this.watchId);
    this.watchId = null;
    this.gpsActive.set(false);
    this.toast.info('GPS reporting paused');
  }

  private async reportPosition(pos: GeolocationPosition): Promise<void> {
    if (!this.vehicleId) return;
    const dto = {
      vehicleId: this.vehicleId,
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      speedKmh: pos.coords.speed ? Math.max(0, pos.coords.speed * 3.6) : 0,
      heading: pos.coords.heading ?? 0,
      status: 'InTransit',
      timestamp: new Date().toISOString(),
    };
    this.mapSvc.updateVehicleMarker(dto);
    this.mapSvc.setView(dto.latitude, dto.longitude, 15);
    try {
      await this.realtime.sendPosition(dto);
    } catch {
    }
  }

  protected async deliver(s: ShipmentListDto): Promise<void> {
    this.busyId.set(s.id);
    try {
      await this.api.markShipmentDelivered(s.id);
      this.shipments.update((list) =>
        list.map((x) => (x.id === s.id ? { ...x, status: 'Delivered' } : x))
      );
      this.toast.success(`${s.trackingCode} delivered`);
    } finally {
      this.busyId.set(null);
    }
  }

  ngOnDestroy(): void {
    this.stopGps();
    this.mapSvc.remove();
    this.realtime.stop();
  }
}
