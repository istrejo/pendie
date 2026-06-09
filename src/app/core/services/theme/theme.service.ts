import { Injectable, computed, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly THEME_KEY = 'pendie_theme';
  private readonly _theme = signal<Theme>(this.resolveInitial());

  readonly theme = this._theme.asReadonly();
  readonly isDark = computed(() => this._theme() === 'dark');

  constructor() {
    this.apply(this._theme());
  }

  toggle(): void {
    this.set(this.isDark() ? 'light' : 'dark');
  }

  set(theme: Theme): void {
    this._theme.set(theme);
    localStorage.setItem(this.THEME_KEY, theme);
    this.apply(theme);
  }

  private apply(theme: Theme): void {
    document.body.classList.toggle('dark', theme === 'dark');
  }

  private resolveInitial(): Theme {
    const saved = localStorage.getItem(this.THEME_KEY) as Theme | null;
    return saved ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  }
}
