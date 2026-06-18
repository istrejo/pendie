import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ThemeService, THEMES, Theme } from '@core/services/theme/theme.service';
import { AuthService } from '@core/services/auth/auth.service';
import { CalendarStore } from '@store/calendar.store';
import { LanguageService, Lang } from '@core/services/language/language.service';
import { AppHeaderComponent } from '@shared/components/app-header/app-header.component';
import {
  IonContent, IonIcon, IonSpinner,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  logOutOutline, personCircleOutline, logoGoogle,
  chevronDown, colorPalette, language, gitMerge, checkmark,
} from 'ionicons/icons';

interface Integration { id: string; icon: string; translateKey: string; }

const INTEGRATIONS: Integration[] = [
  { id: 'google-calendar', icon: 'logo-google', translateKey: 'settings.integrations_items.google_calendar' },
];

@Component({
  selector: 'app-settings',
  templateUrl: 'settings.page.html',
  styleUrls: ['settings.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppHeaderComponent, IonContent, IonIcon, IonSpinner, TranslatePipe],
})
export class SettingsPage {
  private themeSvc    = inject(ThemeService);
  private authSvc     = inject(AuthService);
  private router      = inject(Router);
  private languageSvc = inject(LanguageService);

  protected readonly calendarStore = inject(CalendarStore);
  protected readonly integrations  = INTEGRATIONS;
  protected readonly themes        = THEMES;
  protected readonly currentTheme  = this.themeSvc.theme;
  protected readonly currentLang   = this.languageSvc.currentLang;
  protected readonly userEmail     = signal('');

  constructor() {
    addIcons({ logOutOutline, personCircleOutline, logoGoogle, chevronDown, colorPalette, language, gitMerge, checkmark });
    this.authSvc.getSession().then(session => {
      if (session?.user?.email) this.userEmail.set(session.user.email);
    });
  }

  protected setTheme(id: Theme): void {
    this.themeSvc.set(id);
  }

  protected onLangChange(event: Event): void {
    this.languageSvc.set((event.target as HTMLSelectElement).value as Lang);
  }

  protected connectCalendar(): void    { void this.calendarStore.connect(); }
  protected disconnectCalendar(): void { void this.calendarStore.disconnect(); }

  async logout(): Promise<void> {
    await this.authSvc.signOut();
    await this.router.navigate(['/auth/login'], { replaceUrl: true });
  }
}
