import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../../core/http/api.service';
import { MapService } from '../../../core/map/map.service';
import { ThemeService } from '../../../core/theme/theme.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { ToastService } from '../../../core/toast/toast.service';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';
import { CreateShipmentDto } from '../../../core/models/models';

type PinKind = 'pickup' | 'delivery';

@Component({
  selector: 'app-shipment-form',
  standalone: true,
  imports: [ReactiveFormsModule, PageHeaderComponent],
  templateUrl: './shipment-form.component.html',
  styleUrls: ['./shipment-form.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShipmentFormPage implements OnDestroy {
  private fb = inject(FormBuilder);
  private api = inject(ApiService);
  private mapSvc = inject(MapService);
  private theme = inject(ThemeService);
  private route = inject(ActivatedRoute);
  protected router = inject(Router);
  private toast = inject(ToastService);
  protected i18n = inject(I18nService);

  private mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');

  protected id = signal<string | null>(null);
  protected isEdit = computed(() => !!this.id());
  protected saving = signal(false);
  protected activePin = signal<PinKind | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    description: ['', Validators.required],
    customerName: ['', Validators.required],
    customerPhone: ['', Validators.required],
    pickupAddress: ['', Validators.required],
    pickupLatitude: this.fb.control<number | null>(null, Validators.required),
    pickupLongitude: this.fb.control<number | null>(null, Validators.required),
    deliveryAddress: ['', Validators.required],
    deliveryLatitude: this.fb.control<number | null>(null, Validators.required),
    deliveryLongitude: this.fb.control<number | null>(null, Validators.required),
  });

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    this.id.set(id);

    afterNextRender(() => {
      this.mapSvc.init(this.mapEl().nativeElement, this.theme.isDark());
      this.mapSvc.onMapClick((lat, lng) => {
        const pin = this.activePin();
        if (!pin) return;
        if (pin === 'pickup') {
          this.form.patchValue({ pickupLatitude: lat, pickupLongitude: lng });
        } else {
          this.form.patchValue({ deliveryLatitude: lat, deliveryLongitude: lng });
        }
        this.redrawPins();
        this.activePin.set(null);
      });
      if (id) this.loadShipment(id);
    });
  }

  private async loadShipment(id: string): Promise<void> {
    try {
      const s = await this.api.shipment(id);
      this.form.patchValue({
        description: s.description,
        customerName: s.customerName,
        customerPhone: s.customerPhone,
        pickupAddress: s.pickupAddress,
        pickupLatitude: s.pickupLatitude,
        pickupLongitude: s.pickupLongitude,
        deliveryAddress: s.deliveryAddress,
        deliveryLatitude: s.deliveryLatitude,
        deliveryLongitude: s.deliveryLongitude,
      });
      if (s.pickupLatitude && s.pickupLongitude) {
        this.mapSvc.addPointMarker(s.pickupLatitude, s.pickupLongitude, { kind: 'pickup' });
        this.mapSvc.setView(s.pickupLatitude, s.pickupLongitude, 10);
      }
      if (s.deliveryLatitude && s.deliveryLongitude) {
        this.mapSvc.addPointMarker(s.deliveryLatitude, s.deliveryLongitude, { kind: 'delivery' });
      }
    } catch {
      this.toast.error('Shipment not found');
      this.router.navigate(['/app/shipments']);
    }
  }

  protected selectPin(kind: PinKind): void {
    this.activePin.set(kind);
    this.toast.info(`Click the map to set the ${kind} location`);
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.warning('Please fill all fields and set both locations');
      return;
    }
    this.saving.set(true);
    try {
      const v = this.form.getRawValue();
      const dto: CreateShipmentDto = {
        description: v.description,
        customerName: v.customerName,
        customerPhone: v.customerPhone,
        pickupAddress: v.pickupAddress,
        pickupLatitude: v.pickupLatitude!,
        pickupLongitude: v.pickupLongitude!,
        deliveryAddress: v.deliveryAddress,
        deliveryLatitude: v.deliveryLatitude!,
        deliveryLongitude: v.deliveryLongitude!,
      };
      if (this.id()) {
        await this.api.updateShipment(this.id()!, dto);
        this.toast.success('Shipment updated');
      } else {
        await this.api.createShipment(dto);
        this.toast.success('Shipment created');
      }
      this.router.navigate(['/app/shipments']);
    } finally {
      this.saving.set(false);
    }
  }

  private redrawPins(): void {
    this.mapSvc.clearOverlays();
    const pLat = this.form.controls.pickupLatitude.value;
    const pLng = this.form.controls.pickupLongitude.value;
    const dLat = this.form.controls.deliveryLatitude.value;
    const dLng = this.form.controls.deliveryLongitude.value;
    if (pLat != null && pLng != null) {
      this.mapSvc.addPointMarker(pLat, pLng, { kind: 'pickup', label: 'Pickup' });
    }
    if (dLat != null && dLng != null) {
      this.mapSvc.addPointMarker(dLat, dLng, { kind: 'delivery', label: 'Delivery' });
    }
  }

  ngOnDestroy(): void {
    this.mapSvc.remove();
  }
}
