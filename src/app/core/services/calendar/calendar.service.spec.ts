import { TestBed } from '@angular/core/testing';
import { CalendarService } from './calendar.service';
import { AuthStore } from '../../../store/auth.store';

interface RemoteEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  isAllDay: boolean;
  location: string | null;
  hangoutLink: string | null;
}

function remoteEvent(overrides: Partial<RemoteEvent> = {}): RemoteEvent {
  return {
    id: 'evt-1',
    title: 'Design Sync',
    start: new Date(2026, 5, 12, 10, 0).toISOString(),
    end: new Date(2026, 5, 12, 11, 0).toISOString(),
    isAllDay: false,
    location: null,
    hangoutLink: null,
    ...overrides,
  };
}

describe('CalendarService', () => {
  let service: CalendarService;
  let invokeSpy: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CalendarService,
        { provide: AuthStore, useValue: { userId: () => 'user-1' } },
      ],
    });
    service = TestBed.inject(CalendarService);
    invokeSpy = spyOn(service['functions'], 'invoke');
  });

  // --- getEventsForDate: request shape ---

  it('requests local midnight-to-midnight bounds for the given date', async () => {
    invokeSpy.and.returnValue(
      Promise.resolve({ data: { connected: true, events: [] }, error: null }),
    );

    const date = new Date(2026, 5, 12, 15, 30);
    await service.getEventsForDate(date);

    const expectedMin = new Date(2026, 5, 12, 0, 0, 0, 0).toISOString();
    const expectedMax = new Date(2026, 5, 13, 0, 0, 0, 0).toISOString();
    expect(invokeSpy).toHaveBeenCalledWith('google-calendar-events', {
      body: {
        timeMin: expectedMin,
        timeMax: expectedMax,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
    });
  });

  // --- getEventsForDate: mapping ---

  it('formats a timed event with a display time', async () => {
    invokeSpy.and.returnValue(
      Promise.resolve({
        data: { connected: true, events: [remoteEvent()] },
        error: null,
      }),
    );

    const result = await service.getEventsForDate(new Date(2026, 5, 12));

    expect(result.events.length).toBe(1);
    expect(result.events[0].time).toBe('10:00 AM');
    expect(result.events[0].isAllDay).toBeFalse();
  });

  it('marks all-day events with "All day"', async () => {
    invokeSpy.and.returnValue(
      Promise.resolve({
        data: {
          connected: true,
          events: [
            remoteEvent({
              isAllDay: true,
              start: '2026-06-12',
              end: '2026-06-13',
            }),
          ],
        },
        error: null,
      }),
    );

    const result = await service.getEventsForDate(new Date(2026, 5, 12));

    expect(result.events[0].time).toBe('All day');
    expect(result.events[0].isAllDay).toBeTrue();
  });

  it('maps a hangout link to a meet location', async () => {
    invokeSpy.and.returnValue(
      Promise.resolve({
        data: {
          connected: true,
          events: [remoteEvent({ hangoutLink: 'https://meet.google.com/abc' })],
        },
        error: null,
      }),
    );

    const result = await service.getEventsForDate(new Date(2026, 5, 12));

    expect(result.events[0].locationType).toBe('meet');
    expect(result.events[0].locationDetail).toBe('Google Meet');
  });

  it('maps a physical location', async () => {
    invokeSpy.and.returnValue(
      Promise.resolve({
        data: {
          connected: true,
          events: [remoteEvent({ location: 'Blue Bottle Cafe' })],
        },
        error: null,
      }),
    );

    const result = await service.getEventsForDate(new Date(2026, 5, 12));

    expect(result.events[0].locationType).toBe('location');
    expect(result.events[0].locationDetail).toBe('Blue Bottle Cafe');
  });

  it('assigns the same color role for the same event id', async () => {
    invokeSpy.and.returnValue(
      Promise.resolve({
        data: { connected: true, events: [remoteEvent(), remoteEvent()] },
        error: null,
      }),
    );

    const result = await service.getEventsForDate(new Date(2026, 5, 12));

    expect(result.events[0].colorRole).toBe(result.events[1].colorRole);
  });

  // --- getEventsForDate: connection states ---

  it('passes through a disconnected response', async () => {
    invokeSpy.and.returnValue(
      Promise.resolve({ data: { connected: false, events: [] }, error: null }),
    );

    const result = await service.getEventsForDate(new Date(2026, 5, 12));

    expect(result.connected).toBeFalse();
    expect(result.needsReconnect).toBeFalse();
    expect(result.events).toEqual([]);
  });

  it('passes through needsReconnect', async () => {
    invokeSpy.and.returnValue(
      Promise.resolve({
        data: { connected: false, needsReconnect: true, events: [] },
        error: null,
      }),
    );

    const result = await service.getEventsForDate(new Date(2026, 5, 12));

    expect(result.needsReconnect).toBeTrue();
  });

  it('throws when the edge function returns an error', async () => {
    invokeSpy.and.returnValue(
      Promise.resolve({ data: null, error: new Error('boom') }),
    );

    await expectAsync(
      service.getEventsForDate(new Date(2026, 5, 12)),
    ).toBeRejected();
  });
});
