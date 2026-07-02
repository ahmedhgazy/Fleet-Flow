import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { Subject, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, filter, switchMap } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../core/http/api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { ThemeService } from '../../../core/theme/theme.service';
import { ToastService } from '../../../core/toast/toast.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterPage {
  private fb = inject(FormBuilder);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  protected i18n = inject(I18nService);
  protected theme = inject(ThemeService);

  protected readonly year = new Date().getFullYear();
  protected readonly perks = [
    'Real-time GPS tracking connection',
    'Smart, traffic-aware route lookup',
    'Weather alerts and severe storm warning alerts',
    'Proof of delivery tracking and status updates',
  ];

  protected submitting = signal(false);
  protected showPwd = signal(false);

  readonly resolvedTenantId = signal<string>('');
  readonly resolvedTenantName = signal<string>('');
  readonly isLookingUpTenant = signal<boolean>(false);
  readonly isCompanyLocked = signal<boolean>(false);

  private readonly companyLookupSubject = new Subject<string>();

  readonly form = this.formGroup();

  private formGroup() {
    return this.fb.nonNullable.group({
      companyCode: ['', Validators.required],
      fullName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  constructor() {
    this.companyLookupSubject
      .pipe(
        debounceTime(500),
        distinctUntilChanged(),
        filter((val) => val.trim().length > 1),
        switchMap((code) => {
          this.isLookingUpTenant.set(true);
          this.resolvedTenantId.set('');
          this.resolvedTenantName.set('');
          return of(code).pipe(
            switchMap(async (c) => {
              try {
                return await this.api.lookupTenant(c);
              } catch {
                return null;
              }
            })
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: (res) => {
          this.isLookingUpTenant.set(false);
          if (res) {
            this.resolvedTenantId.set(res.tenantId);
            this.resolvedTenantName.set(res.name);
          } else {
            this.resolvedTenantId.set('');
            this.resolvedTenantName.set('');
          }
        },
        error: () => {
          this.isLookingUpTenant.set(false);
        },
      });

    const hostname = window.location.hostname;
    const parts = hostname.split('.');
    let subdomain = '';
    if (parts.length > 1 && 
        parts[0] !== 'www' && 
        parts[0] !== 'api' && 
        parts[0] !== 'localhost' && 
        parts[0] !== '127') {
      subdomain = parts[0];
    }

    if (subdomain) {
      this.form.patchValue({ companyCode: subdomain });
      this.isCompanyLocked.set(true);
      this.triggerLookup(subdomain);
    } else {
      this.route.queryParams
        .pipe(takeUntilDestroyed())
        .subscribe(params => {
          const company = params['company'];
          if (company) {
            this.form.patchValue({ companyCode: company });
            this.isCompanyLocked.set(true);
            this.triggerLookup(company);
          }
        });
    }

    this.form.get('companyCode')?.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(value => {
        if (value) {
          this.companyLookupSubject.next(value);
        } else {
          this.resolvedTenantId.set('');
          this.resolvedTenantName.set('');
        }
      });
  }

  triggerLookup(code: string) {
    this.isLookingUpTenant.set(true);
    this.api.lookupTenant(code).then(
      (res) => {
        this.isLookingUpTenant.set(false);
        this.resolvedTenantId.set(res.tenantId);
        this.resolvedTenantName.set(res.name);
      },
      () => {
        this.isLookingUpTenant.set(false);
        this.isCompanyLocked.set(false);
      }
    );
  }

  protected strength(): number {
    const p = this.form.controls.password.value;
    if (!p) return 0;
    let score = 0;
    if (p.length >= 6) score++;
    if (p.length >= 10) score++;
    if (/[0-9]/.test(p) && /[a-zA-Z]/.test(p)) score++;
    if (/[^a-zA-Z0-9]/.test(p)) score++;
    return score;
  }

  protected strengthColor(): string {
    const s = this.strength();
    if (s <= 1) return 'bg-red-500';
    if (s === 2) return 'bg-amber-500';
    if (s === 3) return 'bg-blue-500';
    return 'bg-emerald-500';
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid || !this.resolvedTenantId()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    try {
      const v = this.form.getRawValue();
      const payload = {
        fullName: v.fullName.trim(),
        email: v.email.trim(),
        password: v.password,
        tenantId: this.resolvedTenantId(),
        role: 'Driver',
      };
      await this.auth.register(payload);
      this.toast.success(
        this.t(
          'Driver account created successfully! Redirecting...',
          'تم إنشاء حساب السائق بنجاح! جاري تحويلك...',
        )
      );
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 2000);
    } catch (err: any) {
      this.toast.error(
        err.error?.message ||
          this.t(
            'Registration failed. Please try again.',
            'فشل التسجيل. يرجى المحاولة مرة أخرى.',
          )
      );
    } finally {
      this.submitting.set(false);
    }
  }

  protected t(en: string, ar: string): string {
    return this.theme.lang() === 'ar' ? ar : en;
  }

  protected dir(): string {
    return this.theme.lang() === 'ar' ? 'rtl' : 'ltr';
  }
}
