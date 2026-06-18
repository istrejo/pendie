import { Injectable, signal, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export type Lang = 'en' | 'es' | 'system';

const STORAGE_KEY = 'pendie_lang';

function detectBrowserLang(): 'en' | 'es' {
  return navigator.language.startsWith('es') ? 'es' : 'en';
}

function detectDefaultLang(): Lang {
  const stored = localStorage.getItem(STORAGE_KEY) as Lang | null;
  if (stored === 'en' || stored === 'es') return stored;
  return 'system';
}

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private translateSvc = inject(TranslateService);

  readonly currentLang = signal<Lang>(detectDefaultLang());

  init(): void {
    const lang = this.currentLang();
    const effectiveLang = lang === 'system' ? detectBrowserLang() : lang;
    this.translateSvc.addLangs(['en', 'es']);
    this.translateSvc.use(effectiveLang);
  }

  set(lang: Lang): void {
    this.currentLang.set(lang);
    if (lang === 'system') {
      localStorage.removeItem(STORAGE_KEY);
      this.translateSvc.use(detectBrowserLang());
    } else {
      localStorage.setItem(STORAGE_KEY, lang);
      this.translateSvc.use(lang);
    }
  }
}
