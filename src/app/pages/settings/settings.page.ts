import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ThemeService, THEMES, Theme } from '@core/services/theme/theme.service';
import { AuthService } from '@core/services/auth/auth.service';
import { APP_VERSION } from '@core/constants/app-version';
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
  private location    = inject(Location);

  protected readonly calendarStore = inject(CalendarStore);
  protected readonly themes        = THEMES;
  protected readonly currentTheme  = this.themeSvc.theme;
  protected readonly currentLang   = this.languageSvc.currentLang;
  protected readonly userEmail     = signal('');
  protected readonly appVersion    = APP_VERSION;

  constructor() {
    addIcons({ logOutOutline, personCircleOutline, logoGoogle, chevronDown, colorPalette, language, gitMerge, checkmark });
    if (!this.calendarStore.statusChecked()) void this.calendarStore.checkStatus();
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

  protected goBack(): void {
    // A direct load has no previous screen to return to
    if (window.history.length > 1) this.location.back();
    else void this.router.navigate(['/tabs/today']);
  }

  async logout(): Promise<void> {
    await this.authSvc.signOut();
    await this.router.navigate(['/auth/login'], { replaceUrl: true });
  }
}
