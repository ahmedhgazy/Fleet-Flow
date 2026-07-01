import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ThemeService } from '../../core/theme/theme.service';
import { UserRole } from '../../core/models/models';
import { initials } from '../../core/format.util';

interface NavItem {
  path: string;
  icon: string;
  labelKey: string;
  roles?: UserRole[];
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  private sanitizer = inject(DomSanitizer);
  protected auth = inject(AuthService);
  protected theme = inject(ThemeService);
  protected i18n = inject(I18nService);

  protected collapsed = signal(false);
  protected readonly initials = initials;

  protected nav = computed<NavItem[]>(() => {
    const items: NavItem[] = [
      { path: '/app/dashboard', icon: 'grid', labelKey: 'nav.dashboard' },
      { path: '/app/vehicles', icon: 'truck', labelKey: 'nav.vehicles' },
      { path: '/app/drivers', icon: 'user', labelKey: 'nav.drivers' },
      { path: '/app/shipments', icon: 'box', labelKey: 'nav.shipments' },
      { path: '/app/trips', icon: 'route', labelKey: 'nav.trips' },
    ];
    if (this.auth.hasRole('SuperAdmin')) {
      items.push({ path: '/app/tenants', icon: 'building', labelKey: 'nav.admin' });
    }
    return items;
  });

  protected icon(name: string): SafeHtml {
    const a =
      'width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
    const map: Record<string, string> = {
      grid: `<svg ${a}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>`,
      truck: `<svg ${a}><path d="M3 17V6a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v11"/><path d="M14 9h4l3 3v5a1 1 0 0 1-1 1h-1"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/><path d="M3 17h2m10 0h2"/></svg>`,
      user: `<svg ${a}><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></svg>`,
      box: `<svg ${a}><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>`,
      route: `<svg ${a}><circle cx="12" cy="12" r="9"/><path d="M12 2v20M2 12h20"/><circle cx="12" cy="12" r="2"/></svg>`,
      building: `<svg ${a}><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 8h.01M15 8h.01M9 12h.01M15 12h.01M9 16h6"/></svg>`,
    };
    return this.sanitizer.bypassSecurityTrustHtml(map[name] ?? '');
  }

  protected logout(): void {
    this.auth.logout();
  }
}
