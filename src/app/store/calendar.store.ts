import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { CalendarService } from '../core/services/calendar/calendar.service';
import { ScheduleEvent } from '../core/models/schedule-event.model';

interface CalendarState {
  connected: boolean;
  statusChecked: boolean;
  email: string | null;
  events: ScheduleEvent[];
  selectedDate: Date;
  isLoading: boolean;
  isConnecting: boolean;
  error: string | null;
}

const initialState: CalendarState = {
  connected: false,
  statusChecked: false,
  email: null,
  events: [],
  selectedDate: new Date(),
  isLoading: false,
  isConnecting: false,
  error: null,
};

export const CalendarStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    hasEvents: computed(() => store.events().length > 0),
  })),
  withMethods((store, calendarService = inject(CalendarService)) => {
    async function checkStatus(): Promise<void> {
      try {
        const status = await calendarService.getStatus();
        patchState(store, {
          connected: status.connected,
          email: status.email,
          statusChecked: true,
        });
      } catch (e) {
        patchState(store, { error: String(e), statusChecked: true });
      }
    }

    async function loadEventsForDate(date: Date): Promise<void> {
      patchState(store, { selectedDate: date });
      if (store.statusChecked() && !store.connected()) {
        patchState(store, { events: [] });
        return;
      }

      patchState(store, { isLoading: true, error: null });
      try {
        const result = await calendarService.getEventsForDate(date);
        patchState(store, {
          connected: result.connected,
          statusChecked: true,
          events: result.events,
          isLoading: false,
        });
      } catch (e) {
        patchState(store, { error: String(e), isLoading: false });
      }
    }

    return {
      checkStatus,
      loadEventsForDate,

      setError(message: string): void {
        patchState(store, { error: message });
      },

      async connect(): Promise<void> {
        patchState(store, { isConnecting: true, error: null });
        try {
          await calendarService.connect();
        } catch (e) {
          patchState(store, { error: String(e) });
        } finally {
          patchState(store, { isConnecting: false });
        }
      },

      async markConnected(): Promise<void> {
        await checkStatus();
        if (store.connected()) {
          await loadEventsForDate(store.selectedDate());
        }
      },

      async disconnect(): Promise<void> {
        const previous = {
          connected: store.connected(),
          email: store.email(),
          events: store.events(),
        };
        patchState(store, { connected: false, email: null, events: [] });
        try {
          await calendarService.disconnect();
        } catch (e) {
          patchState(store, { ...previous, error: String(e) });
        }
      },
    };
  })
);
