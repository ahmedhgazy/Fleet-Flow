/**
 * TypeScript models mirroring the FleetGuard API DTOs.
 * @see src/FleetGuard.Application/DTOs/AllDtos.cs
 */

// ===== Generic =====
export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginationQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortDescending?: boolean;
}

// ===== Enums (as string unions, matching backend enum names) =====
export type VehicleStatus = 'InTransit' | 'Idle' | 'Delayed' | 'Maintenance';
export type ShipmentStatus =
  | 'Pending'
  | 'PickedUp'
  | 'InTransit'
  | 'NearbyAlert'
  | 'Delivered';
export type TripStatus = 'Planned' | 'Active' | 'Rerouted' | 'Completed' | 'Cancelled';
export type WeatherSeverity = 'Info' | 'Warning' | 'Severe' | 'Extreme';
export type UserRole = 'SuperAdmin' | 'TenantAdmin' | 'Dispatcher' | 'Driver';

// ===== Vehicle =====
export interface VehicleDto {
  id: string;
  plateNumber: string;
  model: string;
  status: string;
  latitude: number | null;
  longitude: number | null;
  currentSpeedKmh: number;
  lastPositionUpdate: string;
  assignedDriverId: string | null;
  assignedDriverName: string | null;
}

export interface VehicleListDto {
  id: string;
  plateNumber: string;
  model: string;
  status: string;
  currentSpeedKmh: number;
  lastPositionUpdate: string;
  assignedDriverName: string | null;
}

export interface CreateVehicleDto {
  plateNumber: string;
  model: string;
}

export interface UpdateVehicleDto {
  plateNumber: string;
  model: string;
  assignedDriverId: string | null;
}

export interface VehiclePositionDto {
  vehicleId: string;
  latitude: number;
  longitude: number;
  speedKmh: number;
  heading: number;
  status: string;
  timestamp: string;
}

// ===== Driver =====
export interface DriverDto {
  id: string;
  fullName: string;
  phoneNumber: string;
  licenseNumber: string;
  isAvailable: boolean;
  assignedVehiclePlate: string | null;
}

export interface CreateDriverDto {
  fullName: string;
  phoneNumber: string;
  licenseNumber: string;
  email?: string | null;
  password?: string | null;
}

export interface UpdateDriverDto {
  fullName: string;
  phoneNumber: string;
  licenseNumber: string;
}

// ===== Shipment =====
export interface ShipmentDto {
  id: string;
  trackingCode: string;
  description: string;
  status: string;
  pickupLatitude: number | null;
  pickupLongitude: number | null;
  pickupAddress: string;
  deliveryLatitude: number | null;
  deliveryLongitude: number | null;
  deliveryAddress: string;
  customerName: string;
  customerPhone: string;
  proximityAlertSent: boolean;
  tripId: string | null;
  createdAt: string;
  deliveredAt: string | null;
}

export interface ShipmentListDto {
  id: string;
  trackingCode: string;
  description: string;
  status: string;
  deliveryAddress: string;
  customerName: string;
  createdAt: string;
  deliveredAt: string | null;
}

export interface CreateShipmentDto {
  description: string;
  pickupLatitude: number;
  pickupLongitude: number;
  pickupAddress: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  deliveryAddress: string;
  customerName: string;
  customerPhone: string;
}

export type UpdateShipmentDto = CreateShipmentDto;

// ===== Trip =====
export interface TripDto {
  id: string;
  vehicleId: string;
  vehiclePlateNumber: string;
  driverId: string;
  driverName: string;
  status: string;
  estimatedDistanceKm: number;
  estimatedDuration: string;
  startedAt: string | null;
  completedAt: string | null;
  shipments: TripShipmentDto[];
  waypoints: WaypointDto[];
  routeGeometry: RouteGeometryDto | null;
}

export interface TripListDto {
  id: string;
  vehiclePlateNumber: string;
  driverName: string;
  status: string;
  estimatedDistanceKm: number;
  estimatedDuration: string;
  shipmentCount: number;
  startedAt: string | null;
}

export interface CreateTripDto {
  vehicleId: string;
  driverId: string;
  shipmentIds: string[];
  originLatitude: number;
  originLongitude: number;
  destinationLatitude: number;
  destinationLongitude: number;
}

export interface TripShipmentDto {
  id: string;
  trackingCode: string;
  status: string;
  deliveryAddress: string;
}

export interface WaypointDto {
  id: string;
  sequenceOrder: number;
  latitude: number | null;
  longitude: number | null;
  label: string | null;
  isCompleted: boolean;
}

export interface RouteGeometryDto {
  coordinates: number[][];
  originLat: number | null;
  originLng: number | null;
  destinationLat: number | null;
  destinationLng: number | null;
}

// ===== Weather =====
export interface WeatherAlertDto {
  id: string;
  tripId: string;
  alertType: string;
  description: string;
  latitude: number | null;
  longitude: number | null;
  distanceAheadKm: number;
  severity: string;
  isActive: boolean;
  detectedAt: string;
  resolvedAt: string | null;
}

export interface WeatherCheckResultDto {
  latitude: number;
  longitude: number;
  temperatureC: number | null;
  windSpeedKmh: number | null;
  precipitationMm: number | null;
  weatherCode: number | null;
  isSevere: boolean;
  alertType: string | null;
}

// ===== Customer Tracking =====
export interface CustomerTrackingDto {
  trackingCode: string;
  status: string;
  driverName: string;
  vehicleId: string | null;
  vehicleLatitude: number | null;
  vehicleLongitude: number | null;
  deliveryLatitude: number | null;
  deliveryLongitude: number | null;
  deliveryAddress: string;
  estimatedArrival: string | null;
  timeline: TrackingTimelineEntry[];
}

export interface TrackingTimelineEntry {
  status: string;
  description: string;
  timestamp: string | null;
  isCompleted: boolean;
  isCurrent: boolean;
}

// ===== Dashboard =====
export interface DashboardSummaryDto {
  activeVehicles: number;
  idleVehicles: number;
  delayedVehicles: number;
  totalVehicles: number;
  shipmentsInTransit: number;
  shipmentsDeliveredToday: number;
  pendingShipments: number;
  activeAlerts: number;
  activeTrips: number;
}

// ===== Proximity =====
export interface ProximityAlertDto {
  shipmentId: string;
  trackingCode: string;
  customerName: string;
  customerPhone: string;
  distanceKm: number;
  driverName: string;
  vehiclePlateNumber: string;
  detectedAt: string;
}

// ===== Auth =====
export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  email: string;
  password: string;
  fullName: string;
  tenantId: string;
  role: string;
}

export interface AuthResponseDto {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  email: string;
  fullName: string;
  role: UserRole;
  tenantId: string;
  tenantName: string;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

/** Public self-registration: creates a tenant + first TenantAdmin. */
export interface SignupDto {
  companyName: string;
  subdomain: string;
  fullName: string;
  email: string;
  password: string;
  defaultLanguage: string;
}

export interface SignupResultDto {
  message: string;
  tenantId: string;
  tenantName: string;
  subdomain: string;
}

// ===== Tenant =====
export interface TenantDto {
  id: string;
  name: string;
  subdomain: string;
  contactEmail: string;
  isActive: boolean;
  defaultLanguage: string;
  createdAt: string;
}

export interface CreateTenantDto {
  name: string;
  subdomain: string;
  contactEmail: string;
  defaultLanguage: string;
}

export interface TenantLookupResult {
  tenantId: string;
  name: string;
  subdomain: string;
}

// ===== Route =====
export interface RouteResponseDto {
  distanceKm: number;
  duration: string;
  coordinates: number[][];
  summary: string | null;
}
