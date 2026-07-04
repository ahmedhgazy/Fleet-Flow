import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../../core/http/api.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { ToastService } from '../../../core/toast/toast.service';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';
import { DriverDto, ShipmentListDto, VehicleListDto } from '../../../core/models/models';

@Component({
  selector: 'app-trip-create',
  standalone: true,
  imports: [ReactiveFormsModule, PageHeaderComponent],
  templateUrl: './trip-create.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TripCreatePage {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private toast = inject(ToastService);
  protected i18n = inject(I18nService);

  protected current = signal(0);
  protected loading = signal(true);
  protected creating = signal(false);

  protected vehicles = signal<VehicleListDto[]>([]);
  protected drivers = signal<DriverDto[]>([]);
  protected pendingShipments = signal<ShipmentListDto[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    vehicleId: [''],
    driverId: [''],
  });

  protected selectedShipments = signal<Set<string>>(new Set());

  protected steps = [
    { idx: 0, label: 'Vehicle' },
    { idx: 1, label: 'Driver' },
    { idx: 2, label: 'Shipments' },
    { idx: 3, label: 'Review' },
  ];

  protected availableDrivers = computed(() => this.drivers().filter((d) => d.isAvailable));
  protected selectedVehicle = computed(() => this.vehicles().find((v) => v.id === this.form.controls.vehicleId.value) ?? null);
  protected selectedDriver = computed(() => this.drivers().find((d) => d.id === this.form.controls.driverId.value) ?? null);

  protected readonly initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  constructor() {
    this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [v, d, s] = await Promise.all([
        this.api.vehicles({ page: 1, pageSize: 50 }),
        this.api.drivers({ page: 1, pageSize: 50 }),
        this.api.shipments({ page: 1, pageSize: 50 }, 'Pending'),
      ]);
      this.vehicles.set(v.items);
      this.drivers.set(d.items);
      this.pendingShipments.set(s.items);
    } finally {
      this.loading.set(false);
    }
  }

  protected pickVehicle(v: VehicleListDto): void {
    this.form.controls.vehicleId.setValue(v.id);
  }

  protected pickDriver(d: DriverDto): void {
    this.form.controls.driverId.setValue(d.id);
  }

  protected toggleShipment(id: string): void {
    this.selectedShipments.update((set) => {
      const next = new Set(set);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  protected canNext(): boolean {
    switch (this.current()) {
      case 0: return !!this.form.controls.vehicleId.value;
      case 1: return !!this.form.controls.driverId.value;
      case 2: return this.selectedShipments().size > 0;
      default: return true;
    }
  }

  protected next(): void {
    if (!this.canNext()) return;
    this.current.update((c) => Math.min(3, c + 1));
  }

  protected back(): void {
    this.current.update((c) => Math.max(0, c - 1));
  }

  protected async create(): Promise<void> {
    this.creating.set(true);
    try {
      const shipments = this.pendingShipments().filter((s) => this.selectedShipments().has(s.id));
      const origin = shipments[0];
      const destination = shipments[shipments.length - 1];
      const trip = await this.api.createTrip({
        vehicleId: this.form.controls.vehicleId.value,
        driverId: this.form.controls.driverId.value,
        shipmentIds: [...this.selectedShipments()],
        originLatitude: 0,
        originLongitude: 0,
        destinationLatitude: 0,
        destinationLongitude: 0,
      });
      this.toast.success('Trip created');
      this.router.navigate(['/app/trips', trip.id]);
    } finally {
      this.creating.set(false);
    }
  }
}
