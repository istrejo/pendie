import { inject, Injectable } from '@angular/core';
import { ModalController } from '@ionic/angular';
import { TasksStore, TaskViewModel } from '../../../../../store/tasks.store';
import { toLocalDateString } from '../../../../../shared/utils/time.util';
import { CreateTaskSheetComponent } from '../../create-task-sheet/create-task-sheet.component';

export interface OpenSheetOptions {
  /** Task to edit; a new one is created when missing. */
  task?: TaskViewModel;
  /** "HH:mm" the sheet starts with. */
  time?: string;
}

/** Encapsulates task-completion business rules for the tasks section. */
@Injectable()
export class TasksSectionService {
  private readonly store = inject(TasksStore);
  private readonly modal = inject(ModalController);

  async openSheet({ task, time }: OpenSheetOptions = {}): Promise<void> {
    const currentOrder = this.store.todayTasks().map((t) => t.id);
    this.store.setEditingTask(task ?? null);
    const modal = await this.modal.create({
      component: CreateTaskSheetComponent,
      componentProps: { prefillDate: toLocalDateString(this.store.selectedDate()), prefillTime: time ?? null },
      cssClass: 'create-task-sheet-modal',
    });
    await modal.present();
    await modal.onWillDismiss();
    this.store.setEditingTask(null);
    await this.afterSheetDismiss(currentOrder);
  }

  /** Toggles a task and cascades the new state to all its subtasks. */
  handleTaskToggle(id: string): void {
    const task = this.store.todayTasks().find((t) => t.id === id);
    const newState = task ? !task.is_completed : true;
    this.store.toggleTaskCompletion(id);
    if (task?.subtasks?.length) {
      this.store.setAllSubtasksCompletion(id, newState);
    }
  }

  /**
   * Toggles a subtask and syncs the parent's completion state.
   * Parent is marked complete only when all subtasks are complete.
   */
  handleSubtaskToggle(parentId: string, subtaskId: string, currentState: boolean): void {
    this.store.toggleSubtaskCompletion(parentId, subtaskId, currentState);

    // patchState is sync — read updated subtask state immediately after toggle
    const parent = this.store.todayTasks().find((t) => t.id === parentId);
    const subtasks = parent?.subtasks ?? [];
    if (!subtasks.length) return;

    const allComplete = subtasks.every((s) => s.is_completed);
    if (allComplete !== parent!.is_completed) {
      this.store.toggleTaskCompletion(parentId);
    }
  }

  /** Refreshes tasks after the create/edit sheet closes and reconciles parent completion. */
  async afterSheetDismiss(currentOrder: string[]): Promise<void> {
    await this.store.silentRefresh(this.store.selectedDate());
    this.store.preserveDisplayOrder(currentOrder);
    this.reconcileParentCompletion();
  }

  /** Ensures each parent task's completion matches its subtasks after a data refresh. */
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
