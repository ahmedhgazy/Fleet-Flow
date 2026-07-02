import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../core/http/api.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { ToastService } from '../../../core/toast/toast.service';
import { ConfirmService } from '../../../shared/ui/confirm-dialog/confirm-dialog.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { DriverDto, PagedResult, PaginationQuery } from '../../../core/models/models';
import { initials } from '../../../core/format.util';

@Component({
  selector: 'app-drivers',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './drivers.component.html',
  imports: [PageHeaderComponent, PaginationComponent, EmptyStateComponent, ReactiveFormsModule],
})
export class DriversPage {
  private api = inject(ApiService);
  protected i18n = inject(I18nService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);
  private fb = inject(FormBuilder);

  protected readonly initials = initials;

  protected result = signal<PagedResult<DriverDto> | null>(null);
  protected loading = signal(true);
  protected query = signal<PaginationQuery>({ page: 1, pageSize: 12 });
  protected showModal = signal(false);
  protected editing = signal<DriverDto | null>(null);
  protected saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    phoneNumber: ['', Validators.required],
    licenseNumber: ['', Validators.required],
    email: [''],
    password: [''],
  });

  constructor() {
    this.load();
  }

  protected rosterStats(): string {
    const r = this.result();
    if (!r) return '';
    const available = r.items.filter((d) => d.isAvailable).length;
    return `${available} ${this.i18n.translate('common.available')} · ${r.totalCount} total`;
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.result.set(await this.api.drivers(this.query()));
    } finally {
      this.loading.set(false);
    }
  }

  protected onPage(page: number): void {
    this.query.update((q) => ({ ...q, page }));
    this.load();
  }

  protected async toggle(d: DriverDto): Promise<void> {
    try {
      await this.api.toggleDriverAvailability(d.id);
      d.isAvailable = !d.isAvailable;
      this.result.update((r) => r && ({ ...r, items: [...r.items] }));
      this.toast.success(`${d.fullName}: ${d.isAvailable ? 'available' : 'unavailable'}`);
    } catch {
      // toast handled by interceptor
    }
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.form.reset();
    this.showModal.set(true);
  }

  protected openEdit(d: DriverDto): void {
    this.editing.set(d);
    this.form.patchValue({
      fullName: d.fullName,
      phoneNumber: d.phoneNumber,
      licenseNumber: d.licenseNumber,
    });
    this.showModal.set(true);
  }

  protected closeModal(): void {
    this.showModal.set(false);
  }

  protected async saveDriver(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    try {
      const v = this.form.getRawValue();
      if (this.editing()) {
        await this.api.updateDriver(this.editing()!.id, {
          fullName: v.fullName,
          phoneNumber: v.phoneNumber,
          licenseNumber: v.licenseNumber,
        });
        this.toast.success('Driver updated');
      } else {
        await this.api.createDriver({
          fullName: v.fullName,
          phoneNumber: v.phoneNumber,
          licenseNumber: v.licenseNumber,
          email: v.email || null,
          password: v.password || null,
        });
        this.toast.success('Driver created');
      }
      this.closeModal();
      this.load();
    } finally {
      this.saving.set(false);
    }
  }
}
