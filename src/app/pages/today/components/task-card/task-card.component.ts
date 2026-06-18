import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { pricetagOutline, checkmarkOutline } from 'ionicons/icons';
import { TaskViewModel } from '../../../../store/tasks.store';
import { ProgressRingComponent } from '../../../../shared/components/progress-ring/progress-ring.component';

@Component({
  selector: 'app-task-card',
  templateUrl: 'task-card.component.html',
  styleUrls: ['task-card.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon, ProgressRingComponent, TranslatePipe],
})
export class TaskCardComponent {
  task = input.required<TaskViewModel>();
  toggled = output<string>();
  selected = output<string>();
  subtaskToggled = output<{ subtaskId: string; currentState: boolean }>();

  subtasks = computed(() => this.task().subtasks ?? []);
  hasSubtasks = computed(() => this.subtasks().length > 0);
  completedCount = computed(
    () => this.subtasks().filter((s) => s.is_completed).length,
  );
  progress = computed(() => {
    if (!this.hasSubtasks()) return this.task().is_completed ? 1 : 0;
    return this.completedCount() / this.subtasks().length;
  });

  constructor() {
    addIcons({ pricetagOutline, checkmarkOutline });
  }

  onToggle(): void {
    this.toggled.emit(this.task().id);
  }

  onSelect(): void {
    this.selected.emit(this.task().id);
  }

  onSubtaskToggle(subtaskId: string, currentState: boolean): void {
    this.subtaskToggled.emit({ subtaskId, currentState });
  }
}
