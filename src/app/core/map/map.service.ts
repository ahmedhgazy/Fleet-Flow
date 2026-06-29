import { Injectable, effect, inject } from '@angular/core';
import * as L from 'leaflet';
import { environment } from '../../../environments/environment';
import { ThemeService } from '../theme/theme.service';
import { VehiclePositionDto } from '../models/models';

/**
 * Thin wrapper around Leaflet used by the dashboard & tracking views.
 * Renders color-coded vehicle markers, route polylines, delivery pins,
 * and weather alert overlays. Uses free OSM/CARTO tiles (no API key).
 *
 * All DOM mutations live here so feature components stay declarative.
 */
@Injectable({ providedIn: 'root' })
export class MapService {
  private theme = inject(ThemeService);
  private map?: L.Map;
  private markers = new Map<string, L.Marker>();
  private layers: L.Layer[] = [];

  constructor() {
    effect(() => {
      this.theme.isDark();
      if (this.isReady) this.setTheme(this.theme.isDark());
    });
  }

  get isReady(): boolean {
    return !!this.map;
  }

  init(container: HTMLElement, dark: boolean): void {
    if (this.map) {
      this.map.remove();
    }
    this.markers.clear();
    this.layers = [];

    const center: L.LatLngExpression = [
      environment.defaultMapCenter.lat,
      environment.defaultMapCenter.lng,
    ];

    this.map = L.map(container, {
      center,
      zoom: environment.defaultMapZoom,
      zoomControl: true,
      attributionControl: true,
      preferCanvas: true,
    });

    const tileUrl = dark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    L.tileLayer(tileUrl, {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(this.map);
  }

  remove(): void {
    this.map?.remove();
    this.map = undefined;
    this.markers.clear();
    this.layers = [];
  }

  /** Swap tile theme without recreating the map. */
  setTheme(dark: boolean): void {
    if (!this.map) return;
    this.map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) this.map!.removeLayer(layer);
    });
    const tileUrl = dark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    L.tileLayer(tileUrl, {
      maxZoom: 19,
      attribution:
        '&copy; OpenStreetMap &copy; CARTO',
    }).addTo(this.map);
  }

  invalidate(): void {
    this.map?.invalidateSize();
  }

  setView(lat: number, lng: number, zoom?: number): void {
    this.map?.setView([lat, lng], zoom ?? this.map.getZoom());
  }

  panTo(lat: number, lng: number): void {
    this.map?.panTo([lat, lng]);
  }

  /** Register a map click handler. Returns an unsubscribe function. */
  onMapClick(handler: (lat: number, lng: number) => void): () => void {
    if (!this.map) return () => {};
    const cb = (e: L.LeafletMouseEvent) => handler(e.latlng.lat, e.latlng.lng);
    this.map.on('click', cb);
    return () => this.map?.off('click', cb);
  }

  /** Create or update a vehicle marker; returns true if the marker is new. */
  updateVehicleMarker(pos: VehiclePositionDto): boolean {
    if (!this.map) return false;
    const latlng: L.LatLngExpression = [pos.latitude, pos.longitude];

    const existing = this.markers.get(pos.vehicleId);
    if (existing) {
      existing.setLatLng(latlng);
      existing.setIcon(this.vehicleIcon(pos.status, pos.heading));
      return false;
    }

    const marker = L.marker(latlng, {
      icon: this.vehicleIcon(pos.status, pos.heading),
      zIndexOffset: 800,
    }).addTo(this.map);
    this.markers.set(pos.vehicleId, marker);
    return true;
  }

  bindVehiclePopup(vehicleId: string, html: string): void {
    const m = this.markers.get(vehicleId);
    m?.bindPopup(html, { className: 'ff-popup', maxWidth: 280 });
  }

  openVehiclePopup(vehicleId: string): void {
    const m = this.markers.get(vehicleId);
    m?.openPopup();
  }

  getVehicleMarker(vehicleId: string): L.Marker | undefined {
    return this.markers.get(vehicleId);
  }

  clearVehicles(): void {
    this.markers.forEach((m) => m.remove());
    this.markers.clear();
  }

  /** Draw a route polyline. Coordinates are [lng, lat] from the backend GeoJSON. */
  drawRoute(coordinates: number[][], opts: { color?: string; dashed?: boolean; fit?: boolean } = {}): void {
    if (!this.map || coordinates.length < 2) return;
    const latlngs: L.LatLngExpression[] = coordinates.map(([lng, lat]) => [lat, lng]);
    const line = L.polyline(latlngs, {
      color: opts.color ?? '#3366ff',
      weight: 5,
      opacity: 0.9,
      dashArray: opts.dashed ? '8 10' : undefined,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(this.map);
    this.layers.push(line);
    if (opts.fit !== false) this.map.fitBounds(line.getBounds(), { padding: [50, 50] });
  }

  addPointMarker(lat: number, lng: number, opts: { color?: string; label?: string; kind?: 'origin' | 'destination' | 'pickup' | 'delivery' } = {}): void {
    if (!this.map) return;
    const color =
      opts.color ?? (opts.kind === 'origin' || opts.kind === 'pickup' ? '#10b981' : '#ef4444');
    const icon = L.divIcon({
      className: '',
      html: `<div style="width:16px;height:16px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4)"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
    const m = L.marker([lat, lng], { icon }).addTo(this.map);
    if (opts.label) m.bindPopup(opts.label);
    this.layers.push(m);
  }

  addWeatherAlert(lat: number, lng: number, severity: string, label: string): void {
    if (!this.map) return;
    const color =
      severity === 'Extreme'
        ? '#7f1d1d'
        : severity === 'Severe'
          ? '#dc2626'
          : severity === 'Warning'
            ? '#f59e0b'
            : '#3b82f6';
    const circle = L.circle([lat, lng], {
      radius: 18000,
      color,
      fillColor: color,
      fillOpacity: 0.18,
      weight: 1.5,
    })
      .bindPopup(label)
      .addTo(this.map);
    this.layers.push(circle);
  }

  clearOverlays(): void {
    this.layers.forEach((l) => l.remove());
    this.layers = [];
  }

  fitToVehicles(): void {
    if (!this.map || this.markers.size === 0) return;
    const group = L.featureGroup(Array.from(this.markers.values()));
    this.map.fitBounds(group.getBounds().pad(0.2));
  }

  /** Color-coded vehicle div-icon with heading arrow + pulsing ring for moving trucks. */
  private vehicleIcon(status: string, heading: number): L.DivIcon {
    const moving = status === 'InTransit';
    const color =
      status === 'InTransit'
        ? '#10b981'
        : status === 'Delayed'
          ? '#ef4444'
          : status === 'Maintenance'
            ? '#8b5cf6'
            : '#f59e0b';
    const ring = moving ? `<span class="absolute inset-0 rounded-full marker-pulse" style="border:0"></span>` : '';
    return L.divIcon({
      className: 'ff-vehicle-marker',
      html: `
        <div style="position:relative;width:38px;height:38px;display:grid;place-items:center">
          ${ring}
          <div style="
            transform:rotate(${heading}deg);
            width:30px;height:30px;border-radius:50%;
            background:${color};border:3px solid #fff;
            box-shadow:0 4px 12px rgba(0,0,0,.35);
            display:grid;place-items:center;color:#fff">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 16.6 21 9.6a2 2 0 0 0 0-2.8l-4-4a2 2 0 0 0-2.8 0L7 9.6"/>
              <path d="M3 21l6-6"/>
            </svg>
          </div>
        </div>`,
      iconSize: [38, 38],
      iconAnchor: [19, 19],
    });
  }
}
