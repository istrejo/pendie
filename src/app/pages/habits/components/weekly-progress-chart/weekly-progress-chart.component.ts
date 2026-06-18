import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { WeekDay } from '../../../../core/services/habits/habits.service';

@Component({
  selector: 'app-weekly-progress-chart',
  templateUrl: 'weekly-progress-chart.component.html',
  styleUrls: ['weekly-progress-chart.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
})
export class WeeklyProgressChartComponent {
  progress = input<WeekDay[]>([]);
  avg = input<number>(0);
}
