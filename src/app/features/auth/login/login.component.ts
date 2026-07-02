import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { ThemeService } from '../../../core/theme/theme.service';
import { ToastService } from '../../../core/toast/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);
  protected i18n = inject(I18nService);
  protected theme = inject(ThemeService);

  protected readonly year = new Date().getFullYear();
  protected readonly stats = [
    { value: '99.9%', label: 'Uptime' },
    { value: '<3s', label: 'Live updates' },
    { value: 'AR/EN', label: 'Languages' },
  ];

  protected submitting = signal(false);
  protected showPwd = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected async fillDemo(): Promise<void> {
    this.form.patchValue({
      email: 'dispatcher@riyadh.com',
      password: 'Password123!',
    });
    await this.submit();
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    try {
      await this.auth.login({
        email: this.form.controls.email.value.trim(),
        password: this.form.controls.password.value,
      });
      this.toast.success(this.i18n.translate('auth.loggedIn'));
      const role = this.auth.role();
      this.router.navigate([role === 'Driver' ? '/driver' : '/app/dashboard']);
    } catch {
    } finally {
      this.submitting.set(false);
    }
  }

  protected onTrack(code: string): void {
    const trimmed = code.trim();
    if (trimmed) {
      this.router.navigate(['/track', trimmed]);
    }
  }

  protected t(en: string, ar: string): string {
    return this.theme.lang() === 'ar' ? ar : en;
  }
}
