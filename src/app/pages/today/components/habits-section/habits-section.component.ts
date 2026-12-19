import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { HabitsStore, HabitViewModel } from '../../../../store/habits.store';
import { HabitChipComponent } from '../habit-chip/habit-chip.component';

@Component({
  selector: 'app-habits-section',
  templateUrl: 'habits-section.component.html',
  styleUrls: ['habits-section.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HabitChipComponent],
})
export class HabitsSectionComponent {
  private store = inject(HabitsStore);

  habits = input.required<HabitViewModel[]>();

  onToggle(id: string): void {
    this.store.toggleHabitCompletion(id);
  }
}
