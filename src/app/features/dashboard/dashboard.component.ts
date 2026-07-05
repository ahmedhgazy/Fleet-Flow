import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/http/api.service';
import { SignalRService } from '../../core/realtime/signalr.service';
import { MapService } from '../../core/map/map.service';
import { ThemeService } from '../../core/theme/theme.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { AuthService } from '../../core/auth/auth.service';
import {
  DashboardSummaryDto,
  VehicleListDto,
  VehiclePositionDto,
  WeatherAlertDto,
} from '../../core/models/models';
import { formatRelative, formatSpeed } from '../../core/format.util';
import { vehicleStatusStyle, severityStyle } from '../../core/status.util';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage implements OnDestroy {
  private api = inject(ApiService);
  private realtime = inject(SignalRService);
  private mapSvc = inject(MapService);
  private theme = inject(ThemeService);
  private auth = inject(AuthService);
  protected i18n = inject(I18nService);

  private mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');

  protected summary = signal<DashboardSummaryDto | null>(null);
  protected alerts = signal<WeatherAlertDto[]>([]);
  protected fleet = signal<VehicleListDto[]>([]);
  protected state = computed(() => this.realtime.state());
  protected lastUpdate = computed(() => this.realtime.lastUpdate());

  private positions = this.realtime.positions;
  private vehiclesById = computed(() => {
    const map = new Map<string, VehicleListDto>();
    for (const v of this.fleet()) map.set(v.id, v);
    return map;
  });

  protected readonly formatRelative = formatRelative;
  protected readonly formatSpeed = formatSpeed;
  protected readonly style = vehicleStatusStyle;

  constructor() {
    this.loadData();

    afterNextRender(() => {
      this.mapSvc.init(this.mapEl().nativeElement, this.theme.isDark());
      this.connectRealtime();
    });

    effect(() => {
      const positions = this.positions();
      const vehicles = this.vehiclesById();
      for (const [id, pos] of positions) {
        this.mapSvc.updateVehicleMarker(pos);
        const v = vehicles.get(id);
        if (v) this.mapSvc.bindVehiclePopup(id, this.popupHtml(v, pos));
      }
    });

  }

  private async loadData(): Promise<void> {
    try {
      const [summary, alerts, vehicles] = await Promise.all([
        this.api.dashboardSummary(),
        this.api.dashboardAlerts(),
        this.api.vehicles({ page: 1, pageSize: 50 }),
      ]);
      this.summary.set(summary);
      this.alerts.set(alerts);
      this.fleet.set(vehicles.items);

      const details = await Promise.all(
        vehicles.items.map((v) => this.api.vehicle(v.id).catch(() => null))
      );
      const seed: VehiclePositionDto[] = details
        .filter((v): v is NonNullable<typeof v> => !!v && v.latitude != null && v.longitude != null)
        .map((v) => ({
          vehicleId: v.id,
          latitude: v.latitude!,
          longitude: v.longitude!,
          speedKmh: v.currentSpeedKmh,
          heading: 0,
          status: v.status,
          timestamp: v.lastPositionUpdate,
        }));
      this.realtime.seedPositions(seed);

      setTimeout(() => {
        if (!this.mapSvc.isReady) return;
        for (const a of alerts) {
          if (a.latitude != null && a.longitude != null) {
            this.mapSvc.addWeatherAlert(a.latitude, a.longitude, a.severity, `${a.alertType}: ${a.description}`);
          }
        }
        if (seed.length) this.mapSvc.fitToVehicles();
      });
    } catch {
    }
  }

  private async connectRealtime(): Promise<void> {
    const token = this.auth.accessToken;
    if (!token) return;
    try {
      await this.realtime.connect(token);
      await this.realtime.joinFleetDashboard();
    } catch {
    }
  }

  protected summaryCards(s: DashboardSummaryDto) {
    return [
      { key: 'active', label: this.i18n.translate('dash.activeVehicles'), value: s.activeVehicles, dot: 'bg-emerald-500' },
      { key: 'idle', label: this.i18n.translate('dash.idleVehicles'), value: s.idleVehicles, dot: 'bg-amber-500' },
      { key: 'delayed', label: this.i18n.translate('dash.delayedVehicles'), value: s.delayedVehicles, dot: 'bg-red-500' },
      { key: 'transit', label: this.i18n.translate('dash.shipmentsInTransit'), value: s.shipmentsInTransit, dot: 'bg-blue-500' },
      { key: 'delivered', label: this.i18n.translate('dash.shipmentsDeliveredToday'), value: s.shipmentsDeliveredToday, dot: 'bg-violet-500' },
      { key: 'trips', label: this.i18n.translate('dash.activeTrips'), value: s.activeTrips, dot: 'bg-cyan-500' },
    ];
  }

  protected isLive(vehicleId: string): boolean {
    return this.positions().has(vehicleId);
  }

  protected focusVehicle(v: VehicleListDto): void {
    const pos = this.positions().get(v.id);
    if (pos) {
      this.mapSvc.setView(pos.latitude, pos.longitude, 14);
      this.mapSvc.openVehiclePopup(v.id);
    } else {
      this.toast_focus(v);
    }
  }

  private toast_focus(v: VehicleListDto): void {
    console.info('No live position for', v.plateNumber);
  }

  protected popupHtml(v: VehicleListDto, pos: VehiclePositionDto): string {
    return `
      <div style="font-family:Inter,sans-serif;min-width:200px">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
          <span style="display:inline-grid;place-items:center;width:30px;height:30px;border-radius:8px;background:${vehicleStatusStyle(v.status).hex};color:#fff">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M3 7h11a3 3 0 0 1 3 3v4h-1l.5 2-3-2H6a3 3 0 0 1-3-3V7Z"/></svg>
          </span>
          <div>
            <strong style="color:#0f172a">${v.plateNumber}</strong>
            <div style="font-size:11px;color:#64748b">${v.model}</div>
          </div>
        </div>
        <div style="font-size:12px;color:#334155;line-height:1.6">
          <div>${this.i18n.translate('common.driver')}: <strong>${v.assignedDriverName ?? '—'}</strong></div>
          <div>${this.i18n.translate('common.speed')}: ${formatSpeed(pos.speedKmh)}</div>
          <div>${this.i18n.translate('common.status')}: ${this.i18n.translate('status.' + v.status)}</div>
        </div>
      </div>`;
  }

  protected connClass(): string {
    switch (this.state()) {
      case 'connected':
        return 'text-emerald-700 dark:text-emerald-300';
      case 'reconnecting':
        return 'text-amber-700 dark:text-amber-300';
      default:
        return 'text-slate-500 dark:text-slate-400';
    }
  }
  protected connDot(): string {
    switch (this.state()) {
      case 'connected':
        return 'bg-emerald-500';
      case 'reconnecting':
        return 'bg-amber-500';
      default:
        return 'bg-slate-400';
    }
  }
  protected connKey(): string {
    switch (this.state()) {
      case 'connected':
        return 'dash.online';
      case 'connecting':
        return 'dash.connecting';
      case 'reconnecting':
        return 'dash.connecting';
      default:
        return 'dash.offline';
    }
  }

  protected alertClass(a: WeatherAlertDto): string {
    const s = severityStyle(a.severity);
    return `${s.bg} ${s.ring} ring-1`;
  }
  protected alertText(a: WeatherAlertDto): string {
    return severityStyle(a.severity).text;
  }
  protected alertBadge(a: WeatherAlertDto): string {
    const s = severityStyle(a.severity);
    return `${s.bg} ${s.text}`;
  }

  ngOnDestroy(): void {
    this.mapSvc.remove();
    this.realtime.stop();
  }
}
