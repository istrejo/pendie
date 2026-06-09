import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { addOutline } from 'ionicons/icons';
import { TasksStore } from '../../../../store/tasks.store';
import { TaskCardComponent } from '../task-card/task-card.component';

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

  constructor() {
    addIcons({ addOutline });
  }

  onToggle(id: string): void {
    this.store.toggleTaskCompletion(id);
  }
}
