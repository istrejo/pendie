import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  QueryList,
  ViewChildren,
  afterNextRender,
  signal,
} from '@angular/core';
import { IonIcon, IonSkeletonText } from '@ionic/angular/standalone';
import { AlertController, ModalController } from '@ionic/angular';
import { CdkDropList, CdkDrag, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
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
  private injector = inject(Injector);

  isDragging = signal(false);
  readonly skeletonItems = [1, 2, 3];

  @ViewChildren(TaskCardComponent, { read: ElementRef })
  private taskCardRefs!: QueryList<ElementRef<HTMLElement>>;

  constructor() {
    addIcons({ addOutline });
  }

  onToggle(id: string): void {
    // FLIP — First: snapshot positions keyed by task id
    const tasks = this.store.todayTasks();
    const task = tasks.find((t) => t.id === id);
    const refs = this.taskCardRefs.toArray();
    const positions = new Map<string, DOMRect>();
    refs.forEach((ref, i) => {
      const taskId = tasks[i]?.id;
      if (taskId) positions.set(taskId, ref.nativeElement.getBoundingClientRect());
    });

    const newState = task ? !task.is_completed : true;
    this.store.toggleTaskCompletion(id);

    if (task?.subtasks?.length) {
      this.store.setAllSubtasksCompletion(id, newState);
    }

    // FLIP — Last / Invert / Play after Angular updates the DOM
    afterNextRender(() => {
      const newTasks = this.store.todayTasks();
      const newRefs = this.taskCardRefs.toArray();
      const moves: { el: HTMLElement; dy: number }[] = [];

      newRefs.forEach((ref, i) => {
        const taskId = newTasks[i]?.id;
        if (!taskId) return;
        const prev = positions.get(taskId);
        if (!prev) return;
        const curr = ref.nativeElement.getBoundingClientRect();
        const dy = prev.top - curr.top;
        if (dy !== 0) moves.push({ el: ref.nativeElement, dy });
      });

      for (const { el, dy } of moves) {
        el.style.transition = 'none';
        el.style.transform = `translateY(${dy}px)`;
      }

      requestAnimationFrame(() => {
        for (const { el } of moves) {
          el.style.transition = 'transform 320ms cubic-bezier(0.4, 0, 0.2, 1)';
          el.style.transform = '';
        }
      });
    }, { injector: this.injector });
  }

  onSubtaskToggle(parentId: string, subtaskId: string, currentState: boolean): void {
    this.store.toggleSubtaskCompletion(parentId, subtaskId, currentState);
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

  onDragStart(): void { this.isDragging.set(true); }
  onDragEnd(): void { this.isDragging.set(false); }

  onDrop(event: CdkDragDrop<TaskViewModel[]>): void {
    if (event.previousIndex === event.currentIndex) return;
    const tasks = [...this.store.todayTasks()];
    moveItemInArray(tasks, event.previousIndex, event.currentIndex);
    this.store.reorderTasks(tasks);
  }

  async openSheet(): Promise<void> {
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
    await this.store.loadTasksForDate(this.store.selectedDate());
  }
}
