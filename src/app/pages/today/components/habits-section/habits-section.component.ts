import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HabitsStore } from '../../../../store/habits.store';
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
  store = inject(HabitsStore);

  onToggle(id: string): void {
    this.store.toggleHabitCompletion(id);
  }
}
