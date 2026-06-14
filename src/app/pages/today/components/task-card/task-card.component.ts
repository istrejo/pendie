import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IonIcon, IonCheckbox } from '@ionic/angular/standalone';
import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { addIcons } from 'ionicons';
import { checkmarkCircle, ellipseOutline, pricetagOutline, reorderTwoOutline, trashOutline } from 'ionicons/icons';
import { TaskViewModel } from '../../../../store/tasks.store';

@Component({
  selector: 'app-task-card',
  templateUrl: 'task-card.component.html',
  styleUrls: ['task-card.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon, IonCheckbox, CdkDragHandle],
})
export class TaskCardComponent {
  task = input.required<TaskViewModel>();
  draggable = input<boolean>(false);
  toggled = output<string>();
  selected = output<string>();
  deleted = output<string>();
  subtaskToggled = output<{ subtaskId: string; currentState: boolean }>();

  subtasks = computed(() => this.task().subtasks ?? []);
  hasSubtasks = computed(() => this.subtasks().length > 0);
  completedCount = computed(() => this.subtasks().filter((s) => s.is_completed).length);
  allComplete = computed(() => this.hasSubtasks() && this.completedCount() === this.subtasks().length);
  progressOffset = computed(() => {
    const circumference = 2 * Math.PI * 14;
    if (!this.hasSubtasks()) return circumference;
    return circumference * (1 - this.completedCount() / this.subtasks().length);
  });

  toggleIcon = computed(() =>
    this.task().is_completed ? 'checkmark-circle' : 'ellipse-outline'
  );

  constructor() {
    addIcons({ checkmarkCircle, ellipseOutline, pricetagOutline, reorderTwoOutline, trashOutline });
  }

  onToggle(): void {
    this.toggled.emit(this.task().id);
  }

  onSelect(): void {
    this.selected.emit(this.task().id);
  }

  onDelete(event: Event): void {
    event.stopPropagation();
    this.deleted.emit(this.task().id);
  }

  onSubtaskToggle(subtaskId: string, currentState: boolean): void {
    this.subtaskToggled.emit({ subtaskId, currentState });
  }
}
