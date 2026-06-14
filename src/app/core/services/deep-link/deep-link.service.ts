import { inject, Injectable } from '@angular/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { CalendarStore } from '../../../store/calendar.store';

const CALENDAR_DEEP_LINK_HOST = 'calendar-connected';

@Injectable({ providedIn: 'root' })
export class DeepLinkService {
  private calendarStore = inject(CalendarStore);

  init(): void {
    void App.addListener('appUrlOpen', ({ url }) => {
      const parsed = this.parse(url);
      if (!parsed) return;

      const host = parsed.hostname || parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (host !== CALENDAR_DEEP_LINK_HOST) return;

      void Browser.close().catch(() => undefined);
      const status = parsed.searchParams.get('status');
      if (status === 'success') {
        void this.calendarStore.markConnected();
      } else if (status === 'error') {
        this.calendarStore.setError(
          parsed.searchParams.get('reason') ?? 'calendar_connection_failed'
        );
      }
    });
  }

  private parse(url: string): URL | null {
    try {
      return new URL(url);
    } catch {
      return null;
    }
  }
}
