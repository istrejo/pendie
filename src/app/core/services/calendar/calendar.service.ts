import { inject, Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { format } from '@formkit/tempo';
import { supabase } from '../../api/supabase.client';
import { EventColorRole, ScheduleEvent } from '../../models/schedule-event.model';
import { AuthStore } from '../../../store/auth.store';

interface RemoteCalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  isAllDay: boolean;
  location: string | null;
  hangoutLink: string | null;
}

interface CalendarEventsResponse {
  connected: boolean;
  needsReconnect?: boolean;
  events: RemoteCalendarEvent[];
}

export interface CalendarStatus {
  connected: boolean;
  email: string | null;
}

export interface CalendarEventsResult {
  connected: boolean;
  needsReconnect: boolean;
  events: ScheduleEvent[];
}

const EVENT_COLOR_ROLES: EventColorRole[] = ['primary', 'secondary', 'tertiary'];

function colorRoleFor(id: string): EventColorRole {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash + id.charCodeAt(i)) % EVENT_COLOR_ROLES.length;
  }
  return EVENT_COLOR_ROLES[hash];
}

@Injectable({ providedIn: 'root' })
export class CalendarService {
  private authStore = inject(AuthStore);
  // supabase.functions is a getter returning a new client per access — cache one instance
  private functions = supabase.functions;

  async connect(): Promise<void> {
    const platform = Capacitor.isNativePlatform() ? 'native' : 'web';
    const { data, error } = await this.functions.invoke('google-calendar-auth', {
      body: { platform },
    });
    if (error || !data?.url) {
      throw error ?? new Error('No consent URL returned');
    }

    if (platform === 'native') {
      await Browser.open({ url: data.url });
    } else {
      window.location.assign(data.url);
    }
  }

  async getStatus(): Promise<CalendarStatus> {
    const { data, error } = await supabase
      .from('calendar_connection_status')
      .select('google_email')
      .maybeSingle();
    if (error) throw error;
    return { connected: data !== null, email: data?.google_email ?? null };
  }

  async getEventsForDate(date: Date): Promise<CalendarEventsResult> {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const { data, error } = await this.functions.invoke('google-calendar-events', {
      body: {
        timeMin: dayStart.toISOString(),
        timeMax: dayEnd.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
    });
    if (error) throw error;

    const response = data as CalendarEventsResponse;
    return {
      connected: response.connected,
      needsReconnect: response.needsReconnect ?? false,
      events: (response.events ?? []).map((event) => this.toScheduleEvent(event)),
    };
  }

  async disconnect(): Promise<void> {
    const userId = this.authStore.userId();
    if (!userId) throw new Error('Not authenticated');
    const { error } = await supabase.from('calendar_connections').delete().eq('user_id', userId);
    if (error) throw error;
  }

  private toScheduleEvent(event: RemoteCalendarEvent): ScheduleEvent {
    const isMeet = !!event.hangoutLink;
    return {
      id: event.id,
      title: event.title,
      start: event.start,
      end: event.end,
      isAllDay: event.isAllDay,
      time: event.isAllDay ? 'All day' : format(new Date(event.start), 'h:mm A'),
      locationType: isMeet ? 'meet' : 'location',
      locationDetail: isMeet ? 'Google Meet' : (event.location ?? ''),
      colorRole: colorRoleFor(event.id),
      meetUrl: event.hangoutLink ?? undefined,
    };
  }

  openMeetUrl(url: string): void {
    window.open(url, '_system');
  }
}
