import { Injectable, computed, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

export interface ThemeConfig {
  id: Theme;
  colors: [string, string, string];
}

export const THEMES: ThemeConfig[] = [
  {
    id: 'light',
    colors: ['#F2F6F3', '#0F4A3C', '#F5B82E'],
  },
  {
    id: 'dark',
    colors: ['#0B1714', '#5FB79B', '#F5B82E'],
  },
];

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
    this.set(this._theme() === 'light' ? 'dark' : 'light');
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
    const saved = localStorage.getItem(this.THEME_KEY);
    // Any other saved value is the retired Monochrome theme, which maps to light
    if (saved) return saved === 'dark' ? 'dark' : 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
