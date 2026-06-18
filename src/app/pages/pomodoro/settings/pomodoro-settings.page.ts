import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonContent,
  IonButton,
  IonIcon,
  IonRange,
  IonToggle,
  IonItem,
  IonLabel,
  IonList,
} from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { AppHeaderComponent } from '../../../shared/components/app-header/app-header.component';
import { addIcons } from 'ionicons';
import { arrowBack, timer, cafe, body, add, remove } from 'ionicons/icons';
import { PomodoroConfigService } from '../services/pomodoro-config.service';

@Component({
  selector: 'app-pomodoro-settings',
  templateUrl: 'pomodoro-settings.page.html',
  styleUrls: ['pomodoro-settings.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AppHeaderComponent,
    IonContent,
    IonButton,
    IonIcon,
    IonRange,
    IonToggle,
    IonItem,
    IonLabel,
    IonList,
    TranslatePipe,
  ],
})
export class PomodoroSettingsPage {
  private config = inject(PomodoroConfigService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  /** Settings signals exposed from the config service — component is thin, no business logic here. */
  focusDuration = this.config.focusDuration;
  shortBreakDuration = this.config.shortBreakDuration;
  longBreakDuration = this.config.longBreakDuration;
  autoStartBreaks = this.config.autoStartBreaks;
  autoStartFocus = this.config.autoStartFocus;
  longBreakInterval = this.config.longBreakInterval;
  canDecrementInterval = this.config.canDecrementInterval;
  canIncrementInterval = this.config.canIncrementInterval;

  constructor() {
    addIcons({ arrowBack, timer, cafe, body, add, remove });
  }

  /** Extracts the numeric value from Ionic's range event and delegates to the config service. */
  updateFocus(event: Event): void {
    this.config.setFocusDuration((event.target as HTMLIonRangeElement).value as number);
  }

  updateShortBreak(event: Event): void {
    this.config.setShortBreakDuration((event.target as HTMLIonRangeElement).value as number);
  }

  updateLongBreak(event: Event): void {
    this.config.setLongBreakDuration((event.target as HTMLIonRangeElement).value as number);
  }

  toggleAutoStartBreaks(): void {
    this.config.toggleAutoStartBreaks();
  }

  toggleAutoStartFocus(): void {
    this.config.toggleAutoStartFocus();
  }

  incrementInterval(): void {
    this.config.incrementLongBreakInterval();
  }

  decrementInterval(): void {
    this.config.decrementLongBreakInterval();
  }

  goBack(): void {
    this.router.navigate(['../'], { relativeTo: this.route });
  }
}
