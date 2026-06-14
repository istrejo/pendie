import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-progress-ring',
  templateUrl: 'progress-ring.component.html',
  styleUrls: ['progress-ring.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressRingComponent {
  /** Value from 0 to 1 */
  progress = input<number>(0);
  clicked = output<void>();

  private readonly circumference = 2 * Math.PI * 14;

  offset = computed(() => this.circumference * (1 - Math.min(1, Math.max(0, this.progress()))));
  isComplete = computed(() => this.progress() >= 1);

  onClick(): void {
    this.clicked.emit();
  }
}
