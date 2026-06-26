export interface Environment {
  production: boolean;
  apiUrl: string;
  hubUrl: string;
  defaultMapCenter: { lat: number; lng: number };
  defaultMapZoom: number;
}

export const environment: Environment = {
  production: false,
  apiUrl: 'http://localhost:5096',
  hubUrl: 'http://localhost:5096/hubs/fleet-tracking',
  defaultMapCenter: { lat: 24.7136, lng: 46.7753 },
  defaultMapZoom: 11,
};

declare global {
  interface Window {
    __env?: Partial<Environment>;
  }
}
if (typeof window !== 'undefined' && window.__env) {
  Object.assign(environment, window.__env);
}
