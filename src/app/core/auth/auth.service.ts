import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponseDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  UserRole,
} from '../models/models';

const TOKEN_KEY = 'fleetflow_access_token';
const REFRESH_KEY = 'fleetflow_refresh_token';
const SESSION_KEY = 'fleetflow_session';

/**
 * Holds the authenticated session as a Signal and persists it to localStorage.
 * The backend resolves the tenant via the JWT `tenant_id` claim, so we just
 * attach the bearer token (see auth.interceptor).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private doc = inject(DOCUMENT);

  private readonly session = signal<AuthResponseDto | null>(this.restore());

  readonly current = this.session.asReadonly();
  readonly isAuthenticated = computed(() => !!this.session());
  readonly role = computed<UserRole | null>(() => this.session()?.role ?? null);
  readonly tenantId = computed(() => this.session()?.tenantId ?? null);
  readonly fullName = computed(() => this.session()?.fullName ?? '');
  readonly tenantName = computed(() => this.session()?.tenantName ?? '');
  readonly email = computed(() => this.session()?.email ?? '');

  get accessToken(): string | null {
    return this.session()?.accessToken ?? null;
  }

  get refreshToken(): string | null {
    return this.session()?.refreshToken ?? null;
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const res = await firstValueFrom(
      this.http.post<AuthResponseDto>(`${environment.apiUrl}/api/auth/login`, dto)
    );
    this.setSession(res);
    return res;
  }

  async register(dto: RegisterDto): Promise<void> {
    await firstValueFrom(
      this.http.post(`${environment.apiUrl}/api/auth/register`, dto, { responseType: 'text' })
    );
  }

  /** Refresh the access token; returns null on failure (caller should log out). */
  async tryRefresh(): Promise<AuthResponseDto | null> {
    const refresh = this.refreshToken;
    if (!refresh) return null;
    try {
      const res = await firstValueFrom(
        this.http.post<AuthResponseDto>(`${environment.apiUrl}/api/auth/refresh`, {
          refreshToken: refresh,
        } as RefreshTokenDto)
      );
      this.setSession(res);
      return res;
    } catch {
      return null;
    }
  }

  logout(redirect = true): void {
    this.session.set(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(SESSION_KEY);
    if (redirect) {
      this.router.navigate(['/login']);
    }
  }

  /** True when the user has any of the provided roles. */
  hasRole(...roles: UserRole[]): boolean {
    const r = this.role();
    return !!r && roles.includes(r);
  }

  /** Dispatcher-or-above (Dispatcher, TenantAdmin, SuperAdmin). */
  get isStaff(): boolean {
    return this.hasRole('Dispatcher', 'TenantAdmin', 'SuperAdmin');
  }

  private setSession(res: AuthResponseDto): void {
    this.session.set(res);
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    localStorage.setItem(REFRESH_KEY, res.refreshToken);
    localStorage.setItem(SESSION_KEY, JSON.stringify(res));
  }

  private restore(): AuthResponseDto | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthResponseDto;
      // Drop session if token is already expired.
      if (new Date(parsed.expiresAt).getTime() < Date.now() && !parsed.refreshToken) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
}
