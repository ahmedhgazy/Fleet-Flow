import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../core/http/api.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { ToastService } from '../../../core/toast/toast.service';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { TenantDto } from '../../../core/models/models';
import { formatDate, initials } from '../../../core/format.util';

@Component({
  selector: 'app-tenants',
  standalone: true,
  imports: [ReactiveFormsModule, PageHeaderComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tenants.component.html',
})
export class TenantsPage {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  protected i18n = inject(I18nService);

  protected readonly formatDate = formatDate;
  protected readonly initials = initials;

  protected tenants = signal<TenantDto[]>([]);
  protected loading = signal(true);
  protected showModal = signal(false);
  protected editing = signal<TenantDto | null>(null);
  protected saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    subdomain: ['', Validators.required],
    contactEmail: ['', [Validators.required, Validators.email]],
    defaultLanguage: ['en', Validators.required],
  });

  constructor() {
    this.load();
  }

  protected tenantStats(): string {
    const t = this.tenants();
    const active = t.filter((x) => x.isActive).length;
    return t.length ? `${active} active · ${t.length} total` : '';
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.tenants.set(await this.api.tenants());
    } finally {
      this.loading.set(false);
    }
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.form.reset({ defaultLanguage: 'en' });
    this.showModal.set(true);
  }

  protected openEdit(t: TenantDto): void {
    this.editing.set(t);
    this.form.patchValue({
      name: t.name,
      subdomain: t.subdomain,
      contactEmail: t.contactEmail,
      defaultLanguage: t.defaultLanguage,
    });
    this.showModal.set(true);
  }

  protected closeModal(): void {
    this.showModal.set(false);
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    try {
      const v = this.form.getRawValue();
      if (this.editing()) {
        await this.api.updateTenant(this.editing()!.id, v);
        this.toast.success('Tenant updated');
      } else {
        await this.api.createTenant(v);
        this.toast.success('Tenant created');
      }
      this.closeModal();
      this.load();
    } finally {
      this.saving.set(false);
    }
  }
}
