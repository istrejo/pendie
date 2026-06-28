import {
  ChangeDetectionStrategy,
  Component,
  computed,
  model,
} from '@angular/core';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-date-slider',
  templateUrl: 'date-slider.component.html',
  styleUrls: ['date-slider.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
})
export class DateSliderComponent {
  selectedDate = model<Date>(new Date());

  days = computed(() => {
    const base = this.selectedDate();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + (i - 3));
      return d;
    });
  });

  isActive(day: Date): boolean {
    return day.toDateString() === this.selectedDate().toDateString();
  }

  selectDate(day: Date): void {
    this.selectedDate.set(day);
  }
}
