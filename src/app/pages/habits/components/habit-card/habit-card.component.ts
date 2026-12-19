import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { checkmarkOutline } from 'ionicons/icons';
import { HabitWeek } from '../../../../core/services/habits/habits.service';
import { LocaleService } from '../../../../core/services/locale/locale.service';
import { ALL_DAYS, DAY_CONFIG, isDaySelected } from '../../../../shared/utils/recurrence-days.util';
import { toLocalDateString, toMinutes } from '../../../../shared/utils/time.util';
import { buildWeekStops, summarizeWeek } from '../../utils/week-stops';

@Component({
  selector: 'app-habit-card',
  templateUrl: 'habit-card.component.html',
  styleUrls: ['habit-card.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon, TranslatePipe],
})
export class HabitCardComponent {
  private locale = inject(LocaleService);

  habit = input.required<HabitWeek>();
  today = input.required<Date>();
  checked = output<void>();
  edit = output<void>();

  stops = computed(() => buildWeekStops(this.habit(), this.today()));
  summary = computed(() => summarizeWeek([this.habit()], this.today()));
  doneToday = computed(() => this.habit().completedDates.includes(toLocalDateString(this.today())));
  /** Days without this habit have nothing to mark, unless it was logged anyway. */
  canMark = computed(() => this.doneToday() || this.stops().includes('today'));

  schedule = computed(() => {
    const days = this.habit().recurrence_days ?? ALL_DAYS;
    const label =
      days === ALL_DAYS
        ? this.locale.text('habits.recurrence.daily')
        : DAY_CONFIG.filter((d) => isDaySelected(days, d.bit)).map((d) => this.locale.text(`days.${d.key}`)).join(', ');
    const time = this.habit().scheduled_time;
    return time ? `${label}, ${this.locale.time(toMinutes(time))}` : label;
  });

  constructor() {
    addIcons({ checkmarkOutline });
  }
}
