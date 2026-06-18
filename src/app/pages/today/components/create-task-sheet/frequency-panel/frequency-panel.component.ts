import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { IonIcon, IonDatetime } from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { arrowBackOutline, checkmarkOutline, calendarNumberOutline } from 'ionicons/icons';
import { CreateTaskService } from '../../../services/create-task.service';

import { DayConfig } from '../../../../../shared/utils/recurrence-days.util';

type PanelOption = 'none' | 'daily' | 'specific';

@Component({
  selector: 'app-frequency-panel',
  templateUrl: 'frequency-panel.component.html',
  styleUrls: ['frequency-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon, IonDatetime, TranslatePipe],
})
export class FrequencyPanelComponent {
  private createTaskService = inject(CreateTaskService);

  panelOption = input.required<PanelOption>();
  days = input.required<DayConfig[]>();
  recurrenceDays = input<number | null>(null);
  dueDate = input<string | null>(null);

  optionSelect = output<PanelOption>();
  dayToggle = output<number>();
  closed = output<void>();
  specificDateChange = output<CustomEvent>();

  constructor() {
    addIcons({ arrowBackOutline, checkmarkOutline, calendarNumberOutline });
  }

  isDaySelected(bit: number): boolean {
    return this.createTaskService.isDaySelected(this.recurrenceDays(), bit);
  }
}
