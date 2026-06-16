import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { addIcons } from 'ionicons';
import {
  barbellOutline, briefcaseOutline, bookOutline, cashOutline, leafOutline,
  repeatOutline, checkmarkOutline, reorderThreeOutline,
} from 'ionicons/icons';
import { HabitWithCompletion } from '../../../../core/services/habits/habits.service';
import { getCategoryIcon } from '../../habits.constants';
import { getRecurrenceLabel } from '../../../../shared/utils/recurrence-days.util';

@Component({
  selector: 'app-habit-card',
  templateUrl: 'habit-card.component.html',
  styleUrls: ['habit-card.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon, CdkDragHandle],
})
export class HabitCardComponent {
  habit = input.required<HabitWithCompletion>();
  checked = output<void>();
  edit = output<void>();

  constructor() {
    addIcons({ barbellOutline, briefcaseOutline, bookOutline, cashOutline, leafOutline, repeatOutline, checkmarkOutline, reorderThreeOutline });
  }

  get icon(): string {
    return getCategoryIcon(this.habit().color);
  }

  get frequencyLabel(): string {
    return getRecurrenceLabel(this.habit().recurrence_days);
  }

  onCheck(): void {
    this.checked.emit();
  }

  onEdit(): void {
    this.edit.emit();
  }
}
