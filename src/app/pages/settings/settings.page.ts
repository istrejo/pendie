import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ThemeService } from '@core/services/theme/theme.service';
import { AuthService } from '@core/services/auth/auth.service';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonIcon, IonButtons } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { logOutOutline } from 'ionicons/icons';

@Component({
  selector: 'app-settings',
  templateUrl: 'settings.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonIcon, IonButtons],
})
export class SettingsPage {
  private themeSvc = inject(ThemeService);
  private authSvc = inject(AuthService);
  private router = inject(Router);

  constructor() {
    addIcons({ logOutOutline });
  }

  toggleTheme() {
    this.themeSvc.toggle();
  }

  async logout() {
    await this.authSvc.signOut();
    await this.router.navigate(['/auth/login'], { replaceUrl: true });
  }
}
