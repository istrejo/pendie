import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { ModalController } from '@ionic/angular';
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
  imports: [IonIcon, TaskCardComponent],
})
export class TasksSectionComponent {
  store = inject(TasksStore);
  private modal = inject(ModalController);

  constructor() {
    addIcons({ addOutline });
  }

  onToggle(id: string): void {
    this.store.toggleTaskCompletion(id);
  }

  onEdit(id: string): void {
    const task = this.store.todayTasks().find((t) => t.id === id);
    if (task) {
      this.store.setEditingTask(task);
      this.openSheet();
    }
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
    const { role } = await modal.onWillDismiss();
    this.store.setEditingTask(null);
    if (role === 'confirm') {
      await this.store.loadTasksForDate(this.store.selectedDate());
    }
  }
}
