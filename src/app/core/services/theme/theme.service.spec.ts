import { TestBed } from '@angular/core/testing';
import { Theme, ThemeService } from './theme.service';

describe('ThemeService', () => {
  let service: ThemeService;
  let localStorageSpy: jasmine.SpyObj<Storage>;

  function stubMatchMedia(matches: boolean): void {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jasmine.createSpy('matchMedia').and.returnValue({ matches }),
    });
  }

  function stubLocalStorage(saved: string | null): void {
    localStorageSpy.getItem.and.returnValue(saved);
    Object.defineProperty(window, 'localStorage', {
      writable: true,
      value: localStorageSpy,
    });
  }

  beforeEach(() => {
    localStorageSpy = jasmine.createSpyObj('localStorage', ['getItem', 'setItem']);
    document.body.className = '';
  });

  afterEach(() => {
    document.body.className = '';
  });

  it('resolves initial theme from localStorage when saved', () => {
    stubLocalStorage('dark');
    stubMatchMedia(false);

    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);

    expect(service.theme()).toBe('dark');
    expect(service.isDark()).toBeTrue();
  });

  it('resolves initial theme from prefers-color-scheme when no saved value', () => {
    stubLocalStorage(null);
    stubMatchMedia(true);

    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);

    expect(service.theme()).toBe('dark');
  });

  it('defaults to light when no saved value and system prefers light', () => {
    stubLocalStorage(null);
    stubMatchMedia(false);

    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);

    expect(service.theme()).toBe('light');
    expect(service.isDark()).toBeFalse();
  });

  it('toggle() flips from light to dark', () => {
    stubLocalStorage('light');
    stubMatchMedia(false);

    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);

    service.toggle();

    expect(service.theme()).toBe('dark');
    expect(localStorageSpy.setItem).toHaveBeenCalledWith('pendie_theme', 'dark');
  });

  it('toggle() flips from dark to monochrome', () => {
    stubLocalStorage('dark');
    stubMatchMedia(false);

    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);

    service.toggle();

    expect(service.theme()).toBe('monochrome');
    expect(localStorageSpy.setItem).toHaveBeenCalledWith('pendie_theme', 'monochrome');
  });

  it('toggle() flips from monochrome to light', () => {
    stubLocalStorage('monochrome');
    stubMatchMedia(false);

    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);

    service.toggle();

    expect(service.theme()).toBe('light');
    expect(localStorageSpy.setItem).toHaveBeenCalledWith('pendie_theme', 'light');
  });

  it('set() adds .dark class to document.body when setting dark theme', () => {
    stubLocalStorage('light');
    stubMatchMedia(false);

    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);

    service.set('dark');

    expect(document.body.classList.contains('dark')).toBeTrue();
  });

  it('set() removes .dark class from document.body when setting light theme', () => {
    stubLocalStorage('dark');
    stubMatchMedia(false);
    document.body.classList.add('dark');

    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);

    service.set('light');

    expect(document.body.classList.contains('dark')).toBeFalse();
  });

  it('isDark computed reflects current theme', () => {
    stubLocalStorage('light');
    stubMatchMedia(false);

    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);

    expect(service.isDark()).toBeFalse();
    service.set('dark');
    expect(service.isDark()).toBeTrue();
    service.set('light');
    expect(service.isDark()).toBeFalse();
  });

  function getThemeFromSet(saved: Theme): ThemeService {
    stubLocalStorage(saved);
    stubMatchMedia(false);
    TestBed.configureTestingModule({});
    return TestBed.inject(ThemeService);
  }

  it('set() persists theme to localStorage', () => {
    service = getThemeFromSet('light');

    service.set('dark');

    expect(localStorageSpy.setItem).toHaveBeenCalledWith('pendie_theme', 'dark');
  });
});
