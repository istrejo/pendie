import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import {
  IonButton, IonIcon, IonSkeletonText,
  IonList, IonItem, IonItemSliding, IonItemOptions, IonItemOption,
} from '@ionic/angular/standalone';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AlertController, ModalController } from '@ionic/angular';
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
import { CreateTaskSheetComponent } from '../create-task-sheet/create-task-sheet.component';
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
  private modal = inject(ModalController);
  private alert = inject(AlertController);
  private translateSvc = inject(TranslateService);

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
    if (task) {
      this.store.setEditingTask(task);
      this.openSheet();
    }
  }

  async onDelete(id: string): Promise<void> {
    const alert = await this.alert.create({
      header: this.translateSvc.instant('today.delete_task.title'),
      message: this.translateSvc.instant('today.delete_task.message'),
      buttons: [
        { text: this.translateSvc.instant('today.delete_task.cancel'), role: 'cancel' },
        {
          text: this.translateSvc.instant('today.delete_task.confirm'),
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
    await this.sectionService.afterSheetDismiss(currentOrder);
  }
}
