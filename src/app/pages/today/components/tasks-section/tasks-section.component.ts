import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { ModalController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline } from 'ionicons/icons';
import { TasksStore } from '../../../../store/tasks.store';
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

  async openCreateSheet(): Promise<void> {
    const modal = await this.modal.create({
      component: CreateTaskSheetComponent,
      initialBreakpoint: 0.5,
      breakpoints: [0, 0.5, 1],
      handle: false,
      cssClass: 'create-task-sheet-modal',
    });
    await modal.present();
    const { role } = await modal.onWillDismiss();
    if (role === 'confirm') {
      await this.store.loadTasksForDate(this.store.selectedDate());
    }
  }
}
