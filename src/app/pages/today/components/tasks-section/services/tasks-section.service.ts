import { inject, Injectable } from '@angular/core';
import { TasksStore } from '../../../../../store/tasks.store';

/** Encapsulates task-completion business rules for the tasks section. */
@Injectable()
export class TasksSectionService {
  private readonly store = inject(TasksStore);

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
