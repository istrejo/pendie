import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmarkCircle, ellipseOutline } from 'ionicons/icons';
import { HabitViewModel } from '../../../../store/habits.store';

@Component({
  selector: 'app-habit-chip',
  templateUrl: 'habit-chip.component.html',
  styleUrls: ['habit-chip.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon],
})
export class HabitChipComponent {
  habit = input.required<HabitViewModel>();
  toggled = output<string>();

  icon = computed(() =>
    this.habit().completed ? 'checkmark-circle' : 'ellipse-outline'
  );

  constructor() {
    addIcons({ checkmarkCircle, ellipseOutline });
  }

  onToggle(): void {
    this.toggled.emit(this.habit().id);
  }
}
