# FleetFlow

A modern, real-time fleet management dashboard. Track vehicles, manage shipments and trips, oversee driver activity, and administer multi-tenant operations — all from a single responsive interface.

Built with **Angular 21** (standalone, zoneless), **Tailwind CSS v4**, **Leaflet** maps, and **SignalR** for live GPS updates.

## Features

- **Real-time GPS tracking** — Live vehicle positions on an interactive Leaflet map with automatic marker updates.
- **Dashboard** — At-a-glance summary of active vehicles, shipments in transit, weather alerts, and fleet KPIs.
- **Vehicle management** — CRUD for fleet vehicles with status tracking (Idle, InTransit, Maintenance, Delayed).
- **Driver management** — Manage driver profiles, assignments, and performance.
- **Shipment management** — Full shipment lifecycle (Pending → PickedUp → InTransit → NearbyAlert → Delivered) with search, filter, and status pipeline.
- **Trip management** — Create, plan, and monitor trips with route visualization and weather-aware rerouting.
- **Driver mobile view** — Dedicated driver interface with GPS reporting, shipment delivery confirmation, and live navigation.
- **Public tracking** — Shareable tracking page for customers to follow their shipment in real time.
- **Multi-tenant admin** — SuperAdmin tenant management with role-based access (SuperAdmin, TenantAdmin, Dispatcher, Driver).
- **i18n** — Built-in internationalization (English/Arabic) with RTL-aware layout.
- **Dark mode** — Full theme toggle persisted across sessions.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Angular 21 (standalone components, zoneless change detection) |
| Styling | Tailwind CSS v4 (design tokens, dark mode, RTL) |
| Maps | Leaflet + OpenStreetMap tiles |
| Real-time | @microsoft/signalr (WebSocket / Server-Sent Events fallback) |
| HTTP | Angular `provideHttpClient` with functional interceptors (auth, loading bar, error toast) |
| Forms | Reactive forms with typed form groups |
| Routing | Angular Router with lazy-loaded feature routes, guards, and breadcrumb-style component input binding |
| Build | Angular CLI 21 (Vite under the hood) |
| Testing | Vitest (via `ng test`) |

## Architecture

```
src/
├── app/
│   ├── core/               # Singleton services, guards, interceptors, models
│   │   ├── auth/           # AuthService, guard, interceptor
│   │   ├── http/           # ApiService, loading/error interceptors
│   │   ├── i18n/           # Translation service
│   │   ├── map/            # Leaflet wrapper service
│   │   ├── models/         # TypeScript DTOs & enums
│   │   ├── realtime/       # SignalR hub connection
│   │   ├── theme/          # Dark mode & language toggles
│   │   ├── toast/          # Global toast notification service
│   │   ├── format.util.ts  # Date, distance, duration, speed formatters
│   │   └── status.util.ts  # Status-to-style mappings
│   ├── shared/
│   │   ├── layout/         # Shell (sidebar nav, header, outlet)
│   │   ├── loading/        # Top loading bar
│   │   ├── toast/          # Toast host container
│   │   └── ui/             # Reusable components
│   │       ├── confirm-dialog/
│   │       ├── empty-state/
│   │       ├── page-header/
│   │       ├── pagination/
│   │       ├── skeleton-rows/
│   │       └── status-badge/
│   └── features/           # Lazy-loaded feature modules (each with .ts/.html/.css)
│       ├── admin/tenants
│       ├── auth/login, register
│       ├── dashboard
│       ├── driver
│       ├── fleet/vehicles, vehicle-form, drivers
│       ├── shipments/shipments, shipment-detail, shipment-form
│       ├── tracking
│       └── trips/trips, trip-create, trip-detail
├── environments/           # Environment config (API base URL, map tile URL, SignalR hub)
├── index.html              # SPA entry with RTL support
├── main.ts                 # Bootstrap (provideClientHydration, zoneless)
└── styles.css              # Tailwind directives + base layer
```

## Getting Started

### Prerequisites

- Node.js 18.19+ (or 20.11+)
- npm 9+

### Setup

```bash
# Clone the repository
git clone https://github.com/your-org/fleetflow-web.git
cd fleetflow-web

# Install dependencies
npm install

# Start the development server
ng serve
```

Navigate to `http://localhost:4200`. The app hot-reloads on source changes.

### Build

```bash
ng build
```

Production artifacts land in `dist/fleet-management`.

### Test

```bash
ng test
```

Runs unit tests via Vitest.

## Environment Configuration

Edit `src/environments/environment.ts` and `environment.prod.ts`:

```ts
export const environment = {
  apiBaseUrl: 'https://your-api.example.com/api',
  signalrHubUrl: 'https://your-api.example.com/hubs/fleet',
  map: {
    tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '...',
  },
};
```

## API

This frontend communicates with the **FleetGuard** REST API + SignalR hub. The API provides endpoints for:

- `GET/POST/PUT /api/vehicles`, `/api/drivers`, `/api/shipments`, `/api/trips`
- `GET /api/dashboard/summary`, `/api/dashboard/alerts`
- `GET /api/tracking/{code}` (public tracking)
- `POST /api/auth/login`, `/api/auth/register`
- `POST /api/shipments/{id}/mark-delivered`

Real-time events flow through the `FleetTrackingHub` SignalR hub.

## License

MIT
