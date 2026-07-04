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
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../../core/http/api.service';
import { MapService } from '../../../core/map/map.service';
import { ThemeService } from '../../../core/theme/theme.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { ToastService } from '../../../core/toast/toast.service';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';
import {
  TripDto,
  WeatherCheckResultDto,
} from '../../../core/models/models';
import { formatDistance, formatDuration } from '../../../core/format.util';

@Component({
  selector: 'app-trip-detail',
  standalone: true,
  imports: [StatusBadgeComponent, PageHeaderComponent],
  templateUrl: './trip-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TripDetailPage implements OnDestroy {
  private api = inject(ApiService);
  private mapSvc = inject(MapService);
  private theme = inject(ThemeService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);
  protected i18n = inject(I18nService);

  private mapEl = viewChild<ElementRef<HTMLDivElement>>('mapEl');

  protected trip = signal<TripDto | null>(null);
  protected weather = signal<WeatherCheckResultDto[]>([]);
  protected weatherLoading = signal(false);

  protected readonly formatDistance = formatDistance;
  protected readonly formatDuration = formatDuration;

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.load(id);

    effect(() => {
      const el = this.mapEl();
      if (el && !this.mapSvc.isReady) {
        this.mapSvc.init(el.nativeElement, this.theme.isDark());
      }
    });

    effect(() => {
      const t = this.trip();
      if (!t || !this.mapSvc.isReady) return;
      this.renderRoute(t);
    });

  }

  private async load(id: string): Promise<void> {
    try {
      this.trip.set(await this.api.trip(id));
    } catch {
      this.toast.error('Trip not found');
      this.router.navigate(['/app/trips']);
    }
  }

  private renderRoute(t: TripDto): void {
    this.mapSvc.clearOverlays();
    const geo = t.routeGeometry;
    if (geo && geo.coordinates.length) {
      this.mapSvc.drawRoute(geo.coordinates, {
        color: t.status === 'Active' ? '#10b981' : '#3366ff',
        dashed: t.status === 'Planned',
      });
    }
    if (geo?.originLat && geo?.originLng) {
      this.mapSvc.addPointMarker(geo.originLat, geo.originLng, { kind: 'pickup', label: 'Origin' });
    }
    if (geo?.destinationLat && geo?.destinationLng) {
      this.mapSvc.addPointMarker(geo.destinationLat, geo.destinationLng, { kind: 'delivery', label: 'Destination' });
    }
    for (const w of t.waypoints) {
      if (w.latitude && w.longitude) {
        this.mapSvc.addPointMarker(w.latitude, w.longitude, {
          color: w.isCompleted ? '#10b981' : '#3b82f6',
          label: w.label || `Checkpoint ${w.sequenceOrder}`,
        });
      }
    }
  }

  protected async loadWeather(t: TripDto): Promise<void> {
    this.weatherLoading.set(true);
    try {
      this.weather.set(await this.api.routeWeather(t.id));
      this.weather().forEach((w) => {
        if (w.isSevere) this.mapSvc.addWeatherAlert(w.latitude, w.longitude, 'Severe', w.alertType || 'Severe weather');
      });
      if (this.weather().some((w) => w.isSevere)) {
        this.toast.warning('Severe weather detected along the route');
      }
    } finally {
      this.weatherLoading.set(false);
    }
  }

  ngOnDestroy(): void {
    this.mapSvc.remove();
  }
}
