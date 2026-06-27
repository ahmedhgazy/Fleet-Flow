import { ShipmentStatus, TripStatus, VehicleStatus } from "./models/models";

/** Tailwind class bundles per status for badges, dots, and accents. */
export interface StatusStyle {
  text: string;
  bg: string;
  ring: string;
  dot: string;
  bar: string;
  hex: string;
}

const STYLES: Record<string, StatusStyle> = {
  green: {
    text: 'text-emerald-700 dark:text-emerald-300',
    bg: 'bg-emerald-100 dark:bg-emerald-500/15',
    ring: 'ring-emerald-500/30',
    dot: 'bg-emerald-500',
    bar: 'bg-emerald-500',
    hex: '#10b981',
  },
  yellow: {
    text: 'text-amber-700 dark:text-amber-300',
    bg: 'bg-amber-100 dark:bg-amber-500/15',
    ring: 'ring-amber-500/30',
    dot: 'bg-amber-500',
    bar: 'bg-amber-500',
    hex: '#f59e0b',
  },
  red: {
    text: 'text-red-700 dark:text-red-300',
    bg: 'bg-red-100 dark:bg-red-500/15',
    ring: 'ring-red-500/30',
    dot: 'bg-red-500',
    bar: 'bg-red-500',
    hex: '#ef4444',
  },
  blue: {
    text: 'text-blue-700 dark:text-blue-300',
    bg: 'bg-blue-100 dark:bg-blue-500/15',
    ring: 'ring-blue-500/30',
    dot: 'bg-blue-500',
    bar: 'bg-blue-500',
    hex: '#3b82f6',
  },
  purple: {
    text: 'text-violet-700 dark:text-violet-300',
    bg: 'bg-violet-100 dark:bg-violet-500/15',
    ring: 'ring-violet-500/30',
    dot: 'bg-violet-500',
    bar: 'bg-violet-500',
    hex: '#8b5cf6',
  },
  gray: {
    text: 'text-slate-600 dark:text-slate-300',
    bg: 'bg-slate-100 dark:bg-slate-700/40',
    ring: 'ring-slate-500/30',
    dot: 'bg-slate-400',
    bar: 'bg-slate-400',
    hex: '#64748b',
  },
};

export function vehicleStatusStyle(status: string): StatusStyle {
  switch (status as VehicleStatus) {
    case 'InTransit':
      return STYLES['green'];
    case 'Idle':
      return STYLES['yellow'];
    case 'Delayed':
      return STYLES['red'];
    case 'Maintenance':
      return STYLES['purple'];
    default:
      return STYLES['gray'];
  }
}

export function shipmentStatusStyle(status: string): StatusStyle {
  switch (status as ShipmentStatus) {
    case 'Pending':
      return STYLES['gray'];
    case 'PickedUp':
      return STYLES['blue'];
    case 'InTransit':
      return STYLES['yellow'];
    case 'NearbyAlert':
      return STYLES['purple'];
    case 'Delivered':
      return STYLES['green'];
    default:
      return STYLES['gray'];
  }
}

export function tripStatusStyle(status: string): StatusStyle {
  switch (status as TripStatus) {
    case 'Planned':
      return STYLES['gray'];
    case 'Active':
      return STYLES['green'];
    case 'Rerouted':
      return STYLES['yellow'];
    case 'Completed':
      return STYLES['blue'];
    case 'Cancelled':
      return STYLES['red'];
    default:
      return STYLES['gray'];
  }
}

export function severityStyle(severity: string): StatusStyle {
  switch (severity) {
    case 'Extreme':
      return STYLES['red'];
    case 'Severe':
      return { ...STYLES['red'], bar: 'bg-red-700' };
    case 'Warning':
      return STYLES['yellow'];
    default:
      return STYLES['blue'];
  }
}

/** Ordered shipment pipeline used by progress visuals. */
export const SHIPMENT_PIPELINE: ShipmentStatus[] = [
  'Pending',
  'PickedUp',
  'InTransit',
  'NearbyAlert',
  'Delivered',
];
