import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

export type Theme = 'light' | 'dark';
export type Lang = 'en' | 'ar';
export type Direction = 'ltr' | 'rtl';

const THEME_KEY = 'fleetflow_theme';
const LANG_KEY = 'fleetflow_lang';

/**
 * Manages dark/light theme, language (en/ar) and document direction (rtl/ltr).
 * State is persisted to localStorage and reflected onto <html>.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private doc = inject(DOCUMENT);

  readonly theme = signal<Theme>(this.readTheme());
  readonly lang = signal<Lang>(this.readLang());
  readonly direction = computed<Direction>(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));
  readonly isDark = computed(() => this.theme() === 'dark');
  readonly isRtl = computed(() => this.direction() === 'rtl');

  constructor() {
    // Apply immediately so first paint is correct.
    this.applyTheme();
    this.applyLang();
  }

  toggleTheme(): void {
    this.theme.update((t) => (t === 'dark' ? 'light' : 'dark'));
    this.applyTheme();
    localStorage.setItem(THEME_KEY, this.theme());
  }

  setTheme(theme: Theme): void {
    this.theme.set(theme);
    this.applyTheme();
    localStorage.setItem(THEME_KEY, theme);
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
    this.applyLang();
    localStorage.setItem(LANG_KEY, lang);
  }

  toggleLang(): void {
    this.setLang(this.lang() === 'en' ? 'ar' : 'en');
  }

  private applyTheme(): void {
    const root = this.doc.documentElement;
    root.classList.toggle('dark', this.theme() === 'dark');
  }

  private applyLang(): void {
    const root = this.doc.documentElement;
    root.setAttribute('dir', this.direction());
    root.setAttribute('lang', this.lang());
  }

  private readTheme(): Theme {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
    // Respect OS preference on first visit.
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  private readLang(): Lang {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === 'en' || stored === 'ar') return stored;
    return 'en';
  }
}
