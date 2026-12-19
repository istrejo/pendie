import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { ScheduleSectionComponent } from './schedule-section.component';
import { CalendarStore } from '../../../../store/calendar.store';
import { ScheduleEvent } from '../../../../core/models/schedule-event.model';
import { provideTranslateTesting } from '../../../../shared/testing/provide-translate-testing';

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

interface MockCalendarStore {
  connected: WritableSignal<boolean>;
  statusChecked: WritableSignal<boolean>;
  email: WritableSignal<string | null>;
  events: WritableSignal<ScheduleEvent[]>;
  isLoading: WritableSignal<boolean>;
  isConnecting: WritableSignal<boolean>;
  error: WritableSignal<string | null>;
  hasEvents: () => boolean;
  connect: jasmine.Spy;
  disconnect: jasmine.Spy;
}

describe('ScheduleSectionComponent', () => {
  let fixture: ComponentFixture<ScheduleSectionComponent>;
  let mockStore: MockCalendarStore;

  beforeEach(async () => {
    const events = signal<ScheduleEvent[]>([]);
    mockStore = {
      connected: signal(false),
      statusChecked: signal(true),
      email: signal<string | null>(null),
      events,
      isLoading: signal(false),
      isConnecting: signal(false),
      error: signal<string | null>(null),
      hasEvents: () => events().length > 0,
      connect: jasmine.createSpy('connect').and.returnValue(Promise.resolve()),
      disconnect: jasmine.createSpy('disconnect').and.returnValue(Promise.resolve()),
    };

    await TestBed.configureTestingModule({
      imports: [ScheduleSectionComponent],
      providers: [{ provide: CalendarStore, useValue: mockStore }, provideTranslateTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ScheduleSectionComponent);
  });

  it('shows the connect button when not connected', () => {
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('ion-button');
    expect(button).toBeTruthy();
    expect(button.textContent).toContain('Connect Google Calendar');
  });

  it('calls connect on button click', () => {
    fixture.detectChanges();

    fixture.nativeElement.querySelector('ion-button').click();

    expect(mockStore.connect).toHaveBeenCalled();
  });

  it('shows the empty message when connected with no events', () => {
    mockStore.connected.set(true);
    mockStore.email.set('user@gmail.com');
    fixture.detectChanges();

    const empty = fixture.nativeElement.querySelector('.empty-state');
    expect(empty).toBeTruthy();
    expect(empty.textContent).toContain('No events today');
    expect(fixture.nativeElement.querySelector('.connect-state')).toBeFalsy();
  });

  it('renders event cards when connected with events', () => {
    mockStore.connected.set(true);
    mockStore.events.set([mockEvent]);
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('app-event-card');
    expect(cards.length).toBe(1);
  });

  it('shows spinner when loading even if previous events exist', () => {
    mockStore.connected.set(true);
    mockStore.events.set([mockEvent]);
    mockStore.isLoading.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('ion-spinner')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('app-event-card').length).toBe(0);
  });

  it('shows the connected email and a disconnect action', () => {
    mockStore.connected.set(true);
    mockStore.email.set('user@gmail.com');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('user@gmail.com');
    const disconnect = fixture.nativeElement.querySelector('.disconnect-button');
    expect(disconnect).toBeTruthy();

    disconnect.click();
    expect(mockStore.disconnect).toHaveBeenCalled();
  });
});
