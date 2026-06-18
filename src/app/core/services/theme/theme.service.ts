import { Injectable, computed, signal } from '@angular/core';

export type Theme = 'light' | 'dark' | 'monochrome';

export interface ThemeConfig {
  id: Theme;
  label: string;
  description: string;
  colors: [string, string, string];
}

export const THEMES: ThemeConfig[] = [
  {
    id: 'light',
    label: 'Pendiente Light',
    description: 'Clean and bright productivity focus',
    colors: ['#f8f9ff', '#004ac6', '#006c49'],
  },
  {
    id: 'dark',
    label: 'Clear Indigo Dark',
    description: 'Deep navy with indigo accents',
    colors: ['#0b1326', '#6366f1', '#7bd0ff'],
  },
  {
    id: 'monochrome',
    label: 'Monochrome',
    description: 'High-contrast minimalist aesthetic',
    colors: ['#131313', '#ffffff', '#8e9192'],
  },
];

const VALID_THEMES = new Set<Theme>(['light', 'dark', 'monochrome']);

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly THEME_KEY = 'pendie_theme';
  private readonly _theme = signal<Theme>(this.resolveInitial());

  readonly theme = this._theme.asReadonly();
  readonly isDark = computed(() => this._theme() !== 'light');

  constructor() {
    this.apply(this._theme());
  }

  toggle(): void {
    const order: Theme[] = ['light', 'dark', 'monochrome'];
    const next = (order.indexOf(this._theme()) + 1) % order.length;
    this.set(order[next]);
  }

  set(theme: Theme): void {
    this._theme.set(theme);
    localStorage.setItem(this.THEME_KEY, theme);
    this.apply(theme);
  }

  private apply(theme: Theme): void {
    document.body.classList.toggle('dark', theme !== 'light');
    document.body.classList.toggle('monochrome', theme === 'monochrome');
  }

  private resolveInitial(): Theme {
    const saved = localStorage.getItem(this.THEME_KEY) as Theme | null;
    if (saved && VALID_THEMES.has(saved)) return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
