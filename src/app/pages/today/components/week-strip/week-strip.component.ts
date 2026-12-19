import { ChangeDetectionStrategy, Component, computed, inject, model } from '@angular/core';
import { LocaleService } from '../../../../core/services/locale/locale.service';
import { addDays, isSameDay, startOfWeek } from '../../../../shared/utils/time.util';

@Component({
  selector: 'app-week-strip',
  templateUrl: 'week-strip.component.html',
  styleUrls: ['week-strip.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeekStripComponent {
  private locale = inject(LocaleService);

  selectedDate = model.required<Date>();

  days = computed(() => {
    const monday = startOfWeek(this.selectedDate());
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i);
      return {
        date,
        number: date.getDate(),
        weekday: this.locale.weekday(date, 'short'),
        label: this.locale.fullDate(date),
        selected: isSameDay(date, this.selectedDate()),
        today: isSameDay(date, new Date()),
      };
    });
  });
}
