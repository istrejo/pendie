import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IonIcon, IonCheckbox } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmarkCircle, ellipseOutline, pricetagOutline } from 'ionicons/icons';
import { TaskViewModel } from '../../../../store/tasks.store';

@Component({
  selector: 'app-task-card',
  templateUrl: 'task-card.component.html',
  styleUrls: ['task-card.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon, IonCheckbox],
})
export class TaskCardComponent {
  task = input.required<TaskViewModel>();
  toggled = output<string>();
  selected = output<string>();

  toggleIcon = computed(() =>
    this.task().is_completed ? 'checkmark-circle' : 'ellipse-outline'
  );

  constructor() {
    addIcons({ checkmarkCircle, ellipseOutline, pricetagOutline });
  }

  onToggle(): void {
    this.toggled.emit(this.task().id);
  }

  onSelect(): void {
    this.selected.emit(this.task().id);
  }
}
