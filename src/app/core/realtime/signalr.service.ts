import { Injectable, computed, signal } from '@angular/core';
import { HubConnection, HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { environment } from '../../../environments/environment';
import { VehiclePositionDto } from '../models/models';

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

/**
 * Real-time fleet tracking over the FleetTrackingHub.
 *
 * Server → Client events:
 *  - ReceivePositionUpdate(VehiclePositionDto)
 *
 * Client → Server methods:
 *  - JoinFleetDashboard()
 *  - JoinVehicleTracking(vehicleId)
 *  - JoinShipmentTracking(trackingCode)
 *
 * The hub authenticates via the `access_token` query string (see Program.cs
 * OnMessageReceived). Tenant isolation is enforced server-side per group.
 */
@Injectable({ providedIn: 'root' })
export class SignalRService {
  private hub?: HubConnection;

  /** Live vehicle positions keyed by vehicleId, as a Signal map. */
  readonly positions = signal<Map<string, VehiclePositionDto>>(new Map());
  readonly state = signal<ConnectionState>('disconnected');
  readonly lastUpdate = signal<Date | null>(null);

  readonly isConnected = computed(() => this.state() === 'connected');

  /** Connect with a JWT. Resolves once started; throws on failure to start. */
  async connect(token: string): Promise<void> {
    // Avoid duplicate connections.
    if (this.hub && this.state() !== 'disconnected') {
      return;
    }

    this.state.set('connecting');
    this.hub = new HubConnectionBuilder()
      .withUrl(environment.hubUrl, { accessTokenFactory: () => token })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(LogLevel.Warning)
      .build();

    this.hub.on('ReceivePositionUpdate', (pos: VehiclePositionDto) => {
      this.positions.update((map) => {
        const next = new Map(map);
        next.set(pos.vehicleId, pos);
        return next;
      });
      this.lastUpdate.set(new Date());
    });

    this.hub.onreconnecting(() => this.state.set('reconnecting'));
    this.hub.onreconnected(() => this.state.set('connected'));
    this.hub.onclose(() => this.state.set('disconnected'));

    await this.hub.start();
    this.state.set('connected');
  }

  async joinFleetDashboard(): Promise<void> {
    await this.hub?.invoke('JoinFleetDashboard');
  }

  async joinVehicleTracking(vehicleId: string): Promise<void> {
    await this.hub?.invoke('JoinVehicleTracking', vehicleId);
  }

  async joinShipmentTracking(trackingCode: string): Promise<void> {
    await this.hub?.invoke('JoinShipmentTracking', trackingCode);
  }

  /** Driver → Server: push a live vehicle position. */
  async sendPosition(position: VehiclePositionDto): Promise<void> {
    await this.hub?.invoke('UpdatePosition', position);
  }

  /** Update a single position locally (e.g. from a REST snapshot on load). */
  seedPositions(items: VehiclePositionDto[]): void {
    this.positions.update((map) => {
      const next = new Map(map);
      for (const p of items) next.set(p.vehicleId, p);
      return next;
    });
  }

  async stop(): Promise<void> {
    this.positions.set(new Map());
    this.lastUpdate.set(null);
    this.state.set('disconnected');
    await this.hub?.stop();
    this.hub = undefined;
  }
}
