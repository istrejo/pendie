import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { IonIcon, IonSkeletonText } from '@ionic/angular/standalone';
import { AlertController, ModalController } from '@ionic/angular';
import {
  CdkDropList,
  CdkDrag,
  CdkDragDrop,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { addIcons } from 'ionicons';
import { addOutline } from 'ionicons/icons';
import { TasksStore, TaskViewModel } from '../../../../store/tasks.store';
import { TaskCardComponent } from '../task-card/task-card.component';
import { CreateTaskSheetComponent } from '../create-task-sheet/create-task-sheet.component';

@Component({
  selector: 'app-tasks-section',
  templateUrl: 'tasks-section.component.html',
  styleUrls: ['tasks-section.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon, IonSkeletonText, TaskCardComponent, CdkDropList, CdkDrag],
})
export class TasksSectionComponent {
  store = inject(TasksStore);
  private modal = inject(ModalController);
  private alert = inject(AlertController);

  isDragging = signal(false);
  readonly skeletonItems = [1, 2, 3];

  constructor() {
    addIcons({ addOutline });
  }

  onToggle(id: string): void {
    const task = this.store.todayTasks().find((t) => t.id === id);
    const newState = task ? !task.is_completed : true;
    this.store.toggleTaskCompletion(id);
    if (task?.subtasks?.length) {
      this.store.setAllSubtasksCompletion(id, newState);
    }
  }

  onSubtaskToggle(
    parentId: string,
    subtaskId: string,
    currentState: boolean,
  ): void {
    this.store.toggleSubtaskCompletion(parentId, subtaskId, currentState);

    // patchState is sync — read updated subtask state immediately
    const parent = this.store.todayTasks().find((t) => t.id === parentId);
    const subtasks = parent?.subtasks ?? [];
    if (!subtasks.length) return;

    const allComplete = subtasks.every((s) => s.is_completed);
    if (allComplete !== parent!.is_completed) {
      this.store.toggleTaskCompletion(parentId);
    }
  }

  onEdit(id: string): void {
    const task = this.store.todayTasks().find((t) => t.id === id);
    if (task) {
      this.store.setEditingTask(task);
      this.openSheet();
    }
  }

  async onDelete(id: string): Promise<void> {
    const alert = await this.alert.create({
      header: 'Delete task',
      message: 'This action cannot be undone.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Delete',
          role: 'destructive',
          handler: () => this.store.deleteTask(id),
        },
      ],
    });
    await alert.present();
  }

  onDragStart(): void {
    this.isDragging.set(true);
  }
  onDragEnd(): void {
    this.isDragging.set(false);
  }

  onDrop(event: CdkDragDrop<TaskViewModel[]>): void {
    if (event.previousIndex === event.currentIndex) return;
    const tasks = [...this.store.todayTasks()];
    moveItemInArray(tasks, event.previousIndex, event.currentIndex);
    this.store.reorderTasks(tasks);
  }

  async openSheet(): Promise<void> {
    const currentOrder = this.store.todayTasks().map((t) => t.id);
    const modal = await this.modal.create({
      component: CreateTaskSheetComponent,
      initialBreakpoint: 1,
      breakpoints: [0, 1],
      handle: true,
      cssClass: 'create-task-sheet-modal',
    });
    await modal.present();
    await modal.onWillDismiss();
    this.store.setEditingTask(null);
    await this.store.silentRefresh(this.store.selectedDate());
    this.store.preserveDisplayOrder(currentOrder);
    this.reconcileParentCompletion();
  }

  private reconcileParentCompletion(): void {
    for (const task of this.store.todayTasks()) {
      const subtasks = task.subtasks ?? [];
      if (!subtasks.length) continue;
      const allComplete = subtasks.every((s) => s.is_completed);
      if (allComplete !== task.is_completed) {
        this.store.toggleTaskCompletion(task.id);
      }
    }
  }
}
