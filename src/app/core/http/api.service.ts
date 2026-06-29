import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateDriverDto,
  CreateShipmentDto,
  CreateTenantDto,
  CreateTripDto,
  CreateVehicleDto,
  CustomerTrackingDto,
  DashboardSummaryDto,
  DriverDto,
  LoginDto,
  PagedResult,
  PaginationQuery,
  RegisterDto,
  RouteResponseDto,
  ShipmentDto,
  ShipmentListDto,
  SignupDto,
  SignupResultDto,
  TenantDto,
  TenantLookupResult,
  TripDto,
  TripListDto,
  UpdateDriverDto,
  UpdateShipmentDto,
  UpdateVehicleDto,
  VehicleDto,
  VehicleListDto,
  VehiclePositionDto,
  WeatherAlertDto,
  WeatherCheckResultDto,
} from '../models/models';

/** Builds query params for the shared pagination contract. */
function toParams(query?: PaginationQuery, extra?: Record<string, string | undefined>): HttpParams {
  let params = new HttpParams();
  if (query) {
    if (query.page) params = params.set('page', query.page);
    if (query.pageSize) params = params.set('pageSize', query.pageSize);
    if (query.search) params = params.set('search', query.search);
    if (query.sortBy) params = params.set('sortBy', query.sortBy);
    params = params.set('sortDescending', String(query.sortDescending ?? false));
  }
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== null && v !== '') params = params.set(k, v);
    }
  }
  return params;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  // ---- Auth ----
  login(dto: LoginDto) {
    return firstValueFrom(
      this.http.post<AuthResponseLike>(`${this.base}/api/auth/login`, dto)
    );
  }
  register(dto: RegisterDto) {
    return firstValueFrom(
      this.http.post(`${this.base}/api/auth/register`, dto, { responseType: 'text' })
    );
  }
  /** Public self-registration: creates a tenant + its first TenantAdmin. */
  signup(dto: SignupDto) {
    return firstValueFrom(
      this.http.post<SignupResultDto>(`${this.base}/api/auth/signup`, dto)
    );
  }
  lookupTenant(subdomainOrCode: string) {
    return firstValueFrom(
      this.http.get<TenantLookupResult>(
        `${this.base}/api/auth/tenant-lookup/${encodeURIComponent(subdomainOrCode)}`
      )
    );
  }

  // ---- Vehicles ----
  vehicles(query?: PaginationQuery) {
    return firstValueFrom(
      this.http.get<PagedResult<VehicleListDto>>(`${this.base}/api/vehicles`, {
        params: toParams(query),
      })
    );
  }
  vehicle(id: string) {
    return firstValueFrom(this.http.get<VehicleDto>(`${this.base}/api/vehicles/${id}`));
  }
  createVehicle(dto: CreateVehicleDto) {
    return firstValueFrom(this.http.post<VehicleDto>(`${this.base}/api/vehicles`, dto));
  }
  updateVehicle(id: string, dto: UpdateVehicleDto) {
    return firstValueFrom(this.http.put<VehicleDto>(`${this.base}/api/vehicles/${id}`, dto));
  }
  deleteVehicle(id: string) {
    return firstValueFrom(this.http.delete(`${this.base}/api/vehicles/${id}`, { responseType: 'text' }));
  }

  // ---- Drivers ----
  drivers(query?: PaginationQuery) {
    return firstValueFrom(
      this.http.get<PagedResult<DriverDto>>(`${this.base}/api/drivers`, {
        params: toParams(query),
      })
    );
  }
  driver(id: string) {
    return firstValueFrom(this.http.get<DriverDto>(`${this.base}/api/drivers/${id}`));
  }
  createDriver(dto: CreateDriverDto) {
    return firstValueFrom(this.http.post<DriverDto>(`${this.base}/api/drivers`, dto));
  }
  updateDriver(id: string, dto: UpdateDriverDto) {
    return firstValueFrom(this.http.put<DriverDto>(`${this.base}/api/drivers/${id}`, dto));
  }
  toggleDriverAvailability(id: string) {
    return firstValueFrom(
      this.http.patch(`${this.base}/api/drivers/${id}/availability`, null, {
        responseType: 'text',
      })
    );
  }

  // ---- Shipments ----
  shipments(query?: PaginationQuery, statusFilter?: string) {
    return firstValueFrom(
      this.http.get<PagedResult<ShipmentListDto>>(`${this.base}/api/shipments`, {
        params: toParams(query, { statusFilter }),
      })
    );
  }
  shipment(id: string) {
    return firstValueFrom(this.http.get<ShipmentDto>(`${this.base}/api/shipments/${id}`));
  }
  createShipment(dto: CreateShipmentDto) {
    return firstValueFrom(this.http.post<ShipmentDto>(`${this.base}/api/shipments`, dto));
  }
  updateShipment(id: string, dto: UpdateShipmentDto) {
    return firstValueFrom(this.http.put<ShipmentDto>(`${this.base}/api/shipments/${id}`, dto));
  }
  markShipmentDelivered(id: string) {
    return firstValueFrom(
      this.http.patch<ShipmentDto>(`${this.base}/api/shipments/${id}/deliver`, null)
    );
  }

  // ---- Trips ----
  trips(query?: PaginationQuery) {
    return firstValueFrom(
      this.http.get<PagedResult<TripListDto>>(`${this.base}/api/trips`, {
        params: toParams(query),
      })
    );
  }
  trip(id: string) {
    return firstValueFrom(this.http.get<TripDto>(`${this.base}/api/trips/${id}`));
  }
  createTrip(dto: CreateTripDto) {
    return firstValueFrom(this.http.post<TripDto>(`${this.base}/api/trips`, dto));
  }
  startTrip(id: string) {
    return firstValueFrom(this.http.patch<TripDto>(`${this.base}/api/trips/${id}/start`, null));
  }
  completeTrip(id: string) {
    return firstValueFrom(this.http.patch<TripDto>(`${this.base}/api/trips/${id}/complete`, null));
  }

  // ---- Tracking (public) ----
  track(code: string) {
    return firstValueFrom(
      this.http.get<CustomerTrackingDto>(`${this.base}/api/tracking/${encodeURIComponent(code)}`)
    );
  }

  // ---- Dashboard ----
  dashboardSummary() {
    return firstValueFrom(
      this.http.get<DashboardSummaryDto>(`${this.base}/api/dashboard/summary`)
    );
  }
  dashboardAlerts() {
    return firstValueFrom(
      this.http.get<WeatherAlertDto[]>(`${this.base}/api/dashboard/alerts`)
    );
  }

  // ---- Weather ----
  routeWeather(tripId: string) {
    return firstValueFrom(
      this.http.get<WeatherCheckResultDto[]>(`${this.base}/api/weather/route/${tripId}`)
    );
  }

  // ---- Tenants (SuperAdmin) ----
  tenants() {
    return firstValueFrom(this.http.get<TenantDto[]>(`${this.base}/api/tenants`));
  }
  tenant(id: string) {
    return firstValueFrom(this.http.get<TenantDto>(`${this.base}/api/tenants/${id}`));
  }
  createTenant(dto: CreateTenantDto) {
    return firstValueFrom(this.http.post<TenantDto>(`${this.base}/api/tenants`, dto));
  }
  updateTenant(id: string, dto: CreateTenantDto) {
    return firstValueFrom(this.http.put<TenantDto>(`${this.base}/api/tenants/${id}`, dto));
  }

  /** Helper to preview a route client-side before trip creation (Mapbox Directions via backend). */
  // NOTE: backend exposes route calculation internally within TripService.CreateAsync;
  // the dedicated route endpoint is not exposed, so previews come from the created trip geometry.
  routePlaceholder(_dto: unknown): Promise<RouteResponseDto | null> {
    return Promise.resolve(null);
  }
}

/** Minimal shape used by AuthService (kept here to avoid a circular import). */
interface AuthResponseLike {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  email: string;
  fullName: string;
  role: string;
  tenantId: string;
  tenantName: string;
}

// VehiclePositionDto is exported via models; re-exported here for callers.
export type { VehiclePositionDto };
