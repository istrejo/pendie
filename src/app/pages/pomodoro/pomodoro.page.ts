import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent, IonButton, IonIcon } from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { AppHeaderComponent } from '../../shared/components/app-header/app-header.component';
import { addIcons } from 'ionicons';
import {
  play,
  pause,
  refresh,
  playSkipForward,
  timer,
  optionsOutline,
  cafe,
  body,
} from 'ionicons/icons';
import { PomodoroStore } from '../../store/pomodoro.store';
import { App } from '@capacitor/app';

@Component({
  selector: 'app-pomodoro',
  templateUrl: 'pomodoro.page.html',
  styleUrls: ['pomodoro.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppHeaderComponent, IonContent, IonButton, IonIcon, TranslatePipe],
})
export class PomodoroPage {
  private store = inject(PomodoroStore);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  isRunning = this.store.isRunning;
  sessionType = this.store.sessionType;
  sessionsCompleted = this.store.sessionsCompleted;
  progress = this.store.progress;
  formattedTime = this.store.formattedTime;
  longBreakInterval = computed(() => this.store.settings().longBreakInterval);

  sessionLabel = computed(() => {
    switch (this.store.sessionType()) {
      case 'focus':
        return 'pomodoro.focus_session';
      case 'shortBreak':
        return 'pomodoro.short_break';
      case 'longBreak':
        return 'pomodoro.long_break';
    }
  });

  sessionIcon = computed(() => {
    switch (this.store.sessionType()) {
      case 'focus':
        return 'body';
      case 'shortBreak':
        return 'cafe';
      case 'longBreak':
        return 'timer';
    }
  });

  /** Circumference of the timer ring's SVG circle (r=45), shared by stroke-dasharray and the offset calc. */
  readonly ringCircumference = 2 * Math.PI * 45;

  strokeDashoffset = computed(() => this.ringCircumference * (1 - this.store.progress()));

  progressDots = computed(() =>
    Array.from({ length: this.longBreakInterval() }, (_, i) => i + 1),
  );

  buttonIcon = computed(() => (this.store.isRunning() ? 'pause' : 'play'));
  buttonLabel = computed(() => (this.store.isRunning() ? 'pomodoro.pause' : 'pomodoro.start'));

  constructor() {
    addIcons({ play, pause, refresh, playSkipForward, timer, optionsOutline, cafe, body });
    App.addListener('resume', () => {
      this.store.recoverFromBackground();
    });
  }

  toggleTimer(): void {
    if (this.store.isRunning()) {
      this.store.pauseTimer();
    } else {
      this.store.startTimer();
    }
  }

  resetTimer(): void {
    this.store.resetTimer();
  }

  skipSession(): void {
    this.store.skipSession();
  }

  openSettings(): void {
    this.router.navigate(['settings'], { relativeTo: this.route });
  }
}
