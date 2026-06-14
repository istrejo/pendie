import { TestBed } from '@angular/core/testing';
import { CalendarStore } from './calendar.store';
import { CalendarService } from '../core/services/calendar/calendar.service';
import { ScheduleEvent } from '../core/models/schedule-event.model';

const mockEvent: ScheduleEvent = {
  id: 'evt-1',
  title: 'Design Sync',
  start: '2026-06-12T10:00:00.000Z',
  end: '2026-06-12T11:00:00.000Z',
  isAllDay: false,
  time: '10:00 AM',
  locationType: 'meet',
  locationDetail: 'Google Meet',
  colorRole: 'primary',
};

describe('CalendarStore', () => {
  let store: InstanceType<typeof CalendarStore>;
  let serviceSpy: jasmine.SpyObj<CalendarService>;

  beforeEach(() => {
    serviceSpy = jasmine.createSpyObj('CalendarService', [
      'connect',
      'getStatus',
      'getEventsForDate',
      'disconnect',
    ]);

    TestBed.configureTestingModule({
      providers: [{ provide: CalendarService, useValue: serviceSpy }],
    });

    store = TestBed.inject(CalendarStore);
  });

  // --- checkStatus ---

  it('patches connection status and email', async () => {
    serviceSpy.getStatus.and.returnValue(
      Promise.resolve({ connected: true, email: 'user@gmail.com' })
    );

    await store.checkStatus();

    expect(store.connected()).toBeTrue();
    expect(store.email()).toBe('user@gmail.com');
    expect(store.statusChecked()).toBeTrue();
  });

  it('records the error and marks status as checked on failure', async () => {
    serviceSpy.getStatus.and.returnValue(Promise.reject(new Error('network')));

    await store.checkStatus();

    expect(store.error()).toContain('network');
    expect(store.statusChecked()).toBeTrue();
  });

  // --- loadEventsForDate ---

  it('loads events and syncs the connected flag', async () => {
    serviceSpy.getEventsForDate.and.returnValue(
      Promise.resolve({ connected: true, needsReconnect: false, events: [mockEvent] })
    );

    await store.loadEventsForDate(new Date(2026, 5, 12));

    expect(store.events()).toEqual([mockEvent]);
    expect(store.connected()).toBeTrue();
    expect(store.hasEvents()).toBeTrue();
    expect(store.isLoading()).toBeFalse();
  });

  it('skips fetching when the user is known to be disconnected', async () => {
    serviceSpy.getStatus.and.returnValue(Promise.resolve({ connected: false, email: null }));
    await store.checkStatus();

    await store.loadEventsForDate(new Date(2026, 5, 12));

    expect(serviceSpy.getEventsForDate).not.toHaveBeenCalled();
    expect(store.events()).toEqual([]);
  });

  it('flips connected off when reconnect is needed', async () => {
    serviceSpy.getStatus.and.returnValue(
      Promise.resolve({ connected: true, email: 'user@gmail.com' })
    );
    await store.checkStatus();

    serviceSpy.getEventsForDate.and.returnValue(
      Promise.resolve({ connected: false, needsReconnect: true, events: [] })
    );
    await store.loadEventsForDate(new Date(2026, 5, 12));

    expect(store.connected()).toBeFalse();
    expect(store.events()).toEqual([]);
  });

  it('records the error and stops loading on fetch failure', async () => {
    serviceSpy.getEventsForDate.and.returnValue(Promise.reject(new Error('boom')));

    await store.loadEventsForDate(new Date(2026, 5, 12));

    expect(store.error()).toContain('boom');
    expect(store.isLoading()).toBeFalse();
  });

  // --- markConnected ---

  it('rechecks status and reloads events for the selected date', async () => {
    serviceSpy.getStatus.and.returnValue(
      Promise.resolve({ connected: true, email: 'user@gmail.com' })
    );
    serviceSpy.getEventsForDate.and.returnValue(
      Promise.resolve({ connected: true, needsReconnect: false, events: [mockEvent] })
    );

    await store.markConnected();

    expect(serviceSpy.getStatus).toHaveBeenCalled();
    expect(serviceSpy.getEventsForDate).toHaveBeenCalled();
    expect(store.events()).toEqual([mockEvent]);
  });

  // --- disconnect ---

  it('clears state optimistically', async () => {
    serviceSpy.getStatus.and.returnValue(
      Promise.resolve({ connected: true, email: 'user@gmail.com' })
    );
    await store.checkStatus();
    serviceSpy.disconnect.and.returnValue(Promise.resolve());

    await store.disconnect();

    expect(store.connected()).toBeFalse();
    expect(store.email()).toBeNull();
    expect(store.events()).toEqual([]);
  });

  it('restores state when disconnect fails', async () => {
    serviceSpy.getStatus.and.returnValue(
      Promise.resolve({ connected: true, email: 'user@gmail.com' })
    );
    await store.checkStatus();
    serviceSpy.disconnect.and.returnValue(Promise.reject(new Error('boom')));

    await store.disconnect();

    expect(store.connected()).toBeTrue();
    expect(store.email()).toBe('user@gmail.com');
    expect(store.error()).toContain('boom');
  });

  // --- setError ---

  it('records an externally reported error', () => {
    store.setError('calendar_connection_failed');

    expect(store.error()).toBe('calendar_connection_failed');
  });

  // --- connect ---

  it('records the error when connect fails', async () => {
    serviceSpy.connect.and.returnValue(Promise.reject(new Error('no url')));

    await store.connect();

    expect(store.error()).toContain('no url');
    expect(store.isConnecting()).toBeFalse();
  });
});
