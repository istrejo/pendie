import { computed, inject, Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

/** Formats dates and times in the app language; Angular's DatePipe is fixed to English here. */
@Injectable({ providedIn: 'root' })
export class LocaleService {
  private translate = inject(TranslateService);

  private lang = computed(() => this.translate.currentLang() ?? 'en');

  private timeFormat = computed(
    () => new Intl.DateTimeFormat(this.lang(), { hour: 'numeric', minute: '2-digit' }),
  );

  /** True when the language writes times with AM/PM, which need a wider column. */
  readonly uses12Hours = computed(() => this.timeFormat().resolvedOptions().hour12 ?? false);

  /** Translated text that updates with the language when read inside a computed. */
  text(key: string): string {
    this.lang();
    return this.translate.instant(key);
  }

  time(minutes: number): string {
    return this.timeFormat().format(new Date(2000, 0, 1, 0, minutes));
  }

  weekday(date: Date, style: 'narrow' | 'short' | 'long'): string {
    return new Intl.DateTimeFormat(this.lang(), { weekday: style }).format(date).replace('.', '');
  }

  /** "Thursday 17", plus the month when it is not the current one. */
  dayTitle(date: Date): string {
    const now = new Date();
    const sameMonth = date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    const day = this.weekday(date, 'long');
    const month = sameMonth
      ? ''
      : ` ${new Intl.DateTimeFormat(this.lang(), { month: 'short' }).format(date).replace('.', '')}`;
    return `${day.charAt(0).toUpperCase()}${day.slice(1)} ${date.getDate()}${month}`;
  }

  fullDate(date: Date): string {
    return new Intl.DateTimeFormat(this.lang(), { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  }
}
