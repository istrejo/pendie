import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  IonButton, IonIcon, IonSkeletonText,
  IonList, IonItem, IonItemSliding, IonItemOptions, IonItemOption,
} from '@ionic/angular/standalone';
import { TranslatePipe } from '@ngx-translate/core';
import {
  CdkDropList,
  CdkDrag,
  CdkDragDrop,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { addIcons } from 'ionicons';
import { addOutline, trashOutline } from 'ionicons/icons';
import { TasksStore, TaskViewModel } from '../../../../store/tasks.store';
import { TaskCardComponent } from '../task-card/task-card.component';
import { DeleteTaskService } from '../../services/delete-task.service';
import { TasksSectionService } from './services/tasks-section.service';

@Component({
  selector: 'app-tasks-section',
  templateUrl: 'tasks-section.component.html',
  styleUrls: ['tasks-section.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonButton, IonIcon, IonSkeletonText,
    IonList, IonItem, IonItemSliding, IonItemOptions, IonItemOption,
    TaskCardComponent, CdkDropList, CdkDrag, TranslatePipe,
  ],
  providers: [TasksSectionService],
})
export class TasksSectionComponent {
  store = inject(TasksStore);
  private sectionService = inject(TasksSectionService);
  private deleteTask = inject(DeleteTaskService);

  /** Tasks with a time live in the timeline; only the rest can be reordered by hand. */
  tasks = computed(() => this.store.todayTasks().filter((t) => !t.scheduled_time));

  isDragging = signal(false);
  readonly skeletonItems = [1, 2, 3];

  constructor() {
    addIcons({ addOutline, trashOutline });
  }

  onToggle(id: string): void {
    this.sectionService.handleTaskToggle(id);
  }

  onSubtaskToggle(parentId: string, subtaskId: string, currentState: boolean): void {
    this.sectionService.handleSubtaskToggle(parentId, subtaskId, currentState);
  }

  onEdit(id: string): void {
    const task = this.store.todayTasks().find((t) => t.id === id);
    if (task) void this.sectionService.openSheet({ task });
  }

  onDelete(id: string): void {
    void this.deleteTask.confirmAndDelete(id);
  }

  onDragStart(): void {
    this.isDragging.set(true);
  }

  onDragEnd(): void {
    this.isDragging.set(false);
  }

  onDrop(event: CdkDragDrop<TaskViewModel[]>): void {
    if (event.previousIndex === event.currentIndex) return;
    const tasks = [...this.tasks()];
    moveItemInArray(tasks, event.previousIndex, event.currentIndex);
    const timed = this.store.todayTasks().filter((t) => t.scheduled_time);
    this.store.reorderTasks([...tasks, ...timed]);
  }

  openSheet(): Promise<void> {
    return this.sectionService.openSheet();
  }
}
