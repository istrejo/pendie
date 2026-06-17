import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent, IonButton, IonIcon } from '@ionic/angular/standalone';
import { AppHeaderComponent } from '../../shared/components/app-header/app-header.component';
import { addIcons } from 'ionicons';
import {
  play,
  pause,
  refresh,
  playSkipForward,
  timer,
  cog,
  cafe,
  body,
} from 'ionicons/icons';
import { PomodoroStore } from '../../store/pomodoro.store';

@Component({
  selector: 'app-pomodoro',
  templateUrl: 'pomodoro.page.html',
  styleUrls: ['pomodoro.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppHeaderComponent, IonContent, IonButton, IonIcon],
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
        return 'Focus Session';
      case 'shortBreak':
        return 'Short Break';
      case 'longBreak':
        return 'Long Break';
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
  buttonLabel = computed(() => (this.store.isRunning() ? 'Pause' : 'Start'));

  constructor() {
    addIcons({ play, pause, refresh, playSkipForward, timer, cog, cafe, body });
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
