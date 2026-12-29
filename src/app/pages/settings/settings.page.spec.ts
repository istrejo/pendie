import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SettingsPage } from './settings.page';
import { AuthService } from '@core/services/auth/auth.service';
import { CalendarStore } from '@store/calendar.store';
import { provideTranslateTesting } from '@shared/testing/provide-translate-testing';

describe('SettingsPage Google Calendar', () => {
  let fixture: ComponentFixture<SettingsPage>;
  const calendar = {
    connected: signal(false),
    statusChecked: signal(true),
    email: signal<string | null>(null),
    isConnecting: signal(false),
    error: signal<string | null>(null),
    checkStatus: jasmine.createSpy('checkStatus'),
    connect: jasmine.createSpy('connect').and.resolveTo(),
    disconnect: jasmine.createSpy('disconnect').and.resolveTo(),
  };

  async function render(): Promise<HTMLElement> {
    fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    calendar.connected.set(false);
    calendar.email.set(null);
    calendar.connect.calls.reset();
    calendar.disconnect.calls.reset();
    TestBed.configureTestingModule({
      imports: [SettingsPage],
      providers: [
        provideRouter([]),
        provideTranslateTesting(),
        { provide: CalendarStore, useValue: calendar },
        { provide: AuthService, useValue: { getSession: () => Promise.resolve(null) } },
      ],
    });
  });

  it('shows which version is running', async () => {
    const el = await render();
    expect(el.querySelector('.app-version')?.textContent).toContain('dev');
  });

  it('connects from Settings', async () => {
    const el = await render();
    el.querySelector<HTMLButtonElement>('.btn-connect')!.click();
    expect(calendar.connect).toHaveBeenCalled();
  });

  it('shows the linked account and disconnects it', async () => {
    calendar.connected.set(true);
    calendar.email.set('demo@example.com');
    const el = await render();
    expect(el.querySelector('.integration-info')!.textContent).toContain('demo@example.com');
    el.querySelector<HTMLButtonElement>('.btn-disconnect')!.click();
    expect(calendar.disconnect).toHaveBeenCalled();
  });

  it('only offers the light and dark themes', async () => {
    const el = await render();
    expect(el.querySelectorAll('button[aria-pressed]').length).toBe(2);
  });
});
