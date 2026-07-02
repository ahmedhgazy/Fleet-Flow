import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../../core/http/api.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { ToastService } from '../../../core/toast/toast.service';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';
import { DriverDto } from '../../../core/models/models';

@Component({
  selector: 'app-vehicle-form',
  standalone: true,
  imports: [ReactiveFormsModule, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './vehicle-form.component.html',
})
export class VehicleFormPage {
  private fb = inject(FormBuilder);
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  protected router = inject(Router);
  private toast = inject(ToastService);
  protected i18n = inject(I18nService);

  protected id = signal<string | null>(null);
  protected isEdit = computed(() => !!this.id());
  protected drivers = signal<DriverDto[]>([]);
  protected saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    plateNumber: ['', [Validators.required]],
    model: ['', [Validators.required]],
    assignedDriverId: this.fb.control<string | null>(null),
  });

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    this.id.set(id);
    this.loadDrivers();
    if (id) this.loadVehicle(id);
  }

  private async loadDrivers(): Promise<void> {
    try {
      const res = await this.api.drivers({ page: 1, pageSize: 50 });
      this.drivers.set(res.items);
    } catch {
      // non-fatal
    }
  }

  private async loadVehicle(id: string): Promise<void> {
    try {
      const v = await this.api.vehicle(id);
      this.form.patchValue({
        plateNumber: v.plateNumber,
        model: v.model,
        assignedDriverId: v.assignedDriverId,
      });
    } catch {
      this.toast.error('Vehicle not found');
      this.router.navigate(['/app/vehicles']);
    }
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    try {
      const value = this.form.getRawValue();
      if (this.id()) {
        await this.api.updateVehicle(this.id()!, {
          plateNumber: value.plateNumber,
          model: value.model,
          assignedDriverId: value.assignedDriverId,
        });
        this.toast.success('Vehicle updated');
      } else {
        await this.api.createVehicle({ plateNumber: value.plateNumber, model: value.model });
        this.toast.success('Vehicle created');
      }
      this.router.navigate(['/app/vehicles']);
    } finally {
      this.saving.set(false);
    }
  }
}
