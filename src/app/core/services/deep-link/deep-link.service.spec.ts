import { TestBed } from '@angular/core/testing';
import { DeepLinkService } from './deep-link.service';
import { CalendarStore } from '../../../store/calendar.store';

// NOTE: Capacitor's App and Browser plugins are implemented via a JS Proxy that
// routes calls through the native bridge. The Proxy intercepts both spyOn() and
// direct property assignment, so callback-based tests cannot be written reliably
// in a Karma/Jasmine browser environment without refactoring the service to accept
// App and Browser as InjectionToken<typeof App> / InjectionToken<typeof Browser>.

describe('DeepLinkService', () => {
  let service: DeepLinkService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        DeepLinkService,
        {
          provide: CalendarStore,
          useValue: {
            markConnected: jasmine.createSpy('markConnected').and.returnValue(Promise.resolve()),
            setError: jasmine.createSpy('setError'),
          },
        },
      ],
    });
    service = TestBed.inject(DeepLinkService);
  });

  it('is created', () => {
    expect(service).toBeTruthy();
  });

  it('init() does not throw synchronously', () => {
    expect(() => service.init()).not.toThrow();
  });

  // Behaviour tests (callback capture, URL parsing, markConnected, setError, Browser.close)
  // require App.addListener to be mockable. Capacitor's Proxy prevents this.
  // Refactor: provide App/Browser via InjectionToken to unlock full test coverage.
  xit('calls markConnected when status=success (pending: Capacitor Proxy blocks mock)');
  xit('calls setError when status=error (pending: Capacitor Proxy blocks mock)');
  xit('ignores non-calendar-connected URLs (pending: Capacitor Proxy blocks mock)');
  xit('ignores malformed URLs (pending: Capacitor Proxy blocks mock)');
});
