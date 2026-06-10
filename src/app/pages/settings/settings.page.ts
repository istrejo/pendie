import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ThemeService } from '@core/services/theme/theme.service';
import { IonContent, IonHeader, IonTitle, IonToolbar , IonButton, IonIcon, IonButtons} from '@ionic/angular/standalone';

@Component({
  selector: 'app-settings',
  templateUrl: 'settings.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonIcon, IonButtons],
})
export class SettingsPage {
  private themeSvc = inject(ThemeService);

  onClick() {
    this.themeSvc.toggle();
  }
}
