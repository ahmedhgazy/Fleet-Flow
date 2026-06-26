import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { Shell } from './shared/layout/shell.component';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginPage),
    title: 'Sign in — FleetFlow',
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register.component').then((m) => m.RegisterPage),
    title: 'Create account — FleetFlow',
  },
  {
    path: 'track/:trackingCode',
    loadComponent: () => import('./features/tracking/tracking.component').then((m) => m.TrackingPage),
    title: 'Track your shipment — FleetFlow',
  },

  {
    path: 'app',
    component: Shell,
    canActivate: [authGuard(['Dispatcher', 'TenantAdmin', 'SuperAdmin']).canActivate],
    canActivateChild: [authGuard(['Dispatcher', 'TenantAdmin', 'SuperAdmin']).canActivateChild],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardPage),
        title: 'Dashboard — FleetFlow',
      },
      {
        path: 'vehicles',
        loadComponent: () => import('./features/fleet/vehicles/vehicles.component').then((m) => m.VehiclesPage),
        title: 'Vehicles — FleetFlow',
      },
      {
        path: 'vehicles/new',
        loadComponent: () => import('./features/fleet/vehicle-form/vehicle-form.component').then((m) => m.VehicleFormPage),
        title: 'New vehicle — FleetFlow',
      },
      {
        path: 'vehicles/:id',
        loadComponent: () => import('./features/fleet/vehicle-form/vehicle-form.component').then((m) => m.VehicleFormPage),
        title: 'Edit vehicle — FleetFlow',
      },
      {
        path: 'drivers',
        loadComponent: () => import('./features/fleet/drivers/drivers.component').then((m) => m.DriversPage),
        title: 'Drivers — FleetFlow',
      },
      {
        path: 'shipments',
        loadComponent: () => import('./features/shipments/shipments/shipments.component').then((m) => m.ShipmentsPage),
        title: 'Shipments — FleetFlow',
      },
      {
        path: 'shipments/new',
        loadComponent: () => import('./features/shipments/shipment-form/shipment-form.component').then((m) => m.ShipmentFormPage),
        title: 'New shipment — FleetFlow',
      },
      {
        path: 'shipments/:id',
        loadComponent: () => import('./features/shipments/shipment-detail/shipment-detail.component').then((m) => m.ShipmentDetailPage),
        title: 'Shipment — FleetFlow',
      },
      {
        path: 'shipments/:id/edit',
        loadComponent: () => import('./features/shipments/shipment-form/shipment-form.component').then((m) => m.ShipmentFormPage),
        title: 'Edit shipment — FleetFlow',
      },
      {
        path: 'trips',
        loadComponent: () => import('./features/trips/trips/trips.component').then((m) => m.TripsPage),
        title: 'Trips — FleetFlow',
      },
      {
        path: 'trips/new',
        loadComponent: () => import('./features/trips/trip-create/trip-create.component').then((m) => m.TripCreatePage),
        title: 'New trip — FleetFlow',
      },
      {
        path: 'trips/:id',
        loadComponent: () => import('./features/trips/trip-detail/trip-detail.component').then((m) => m.TripDetailPage),
        title: 'Trip — FleetFlow',
      },
      {
        path: 'tenants',
        loadComponent: () => import('./features/admin/tenants/tenants.component').then((m) => m.TenantsPage),
        title: 'Tenants — FleetFlow',
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },

  {
    path: 'driver',
    canActivate: [authGuard(['Driver']).canActivate],
    loadComponent: () => import('./features/driver/driver.component').then((m) => m.DriverPage),
    title: 'Driver — FleetFlow',
  },

  { path: '', redirectTo: 'app/dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'app/dashboard' },
];
