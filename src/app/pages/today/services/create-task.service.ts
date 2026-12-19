import { inject, Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { TasksStore } from '../../../store/tasks.store';
import { CreateTaskDto, Task, TasksService } from '../../../core/services/tasks/tasks.service';
import {
  ALL_DAYS,
  WEEKDAYS,
  toggleDay as toggleDayBit,
  isDaySelected as isDayBitSelected,
} from '../../../shared/utils/recurrence-days.util';

export interface SubtaskFormValue {
  id: string | null;
  title: string;
  is_completed: boolean;
}

export interface TaskFormValue {
  title: string;
  description: string;
  due_date: string | null;
  frequency: 'daily' | null;
  recurrence_days: number | null;
  priority: 'high' | 'medium' | 'low';
  tag: string;
  is_completed: boolean;
  scheduled_time?: string | null;
  duration_minutes?: number | null;
  subtasks: SubtaskFormValue[];
}

@Injectable()
export class CreateTaskService {
  private readonly store = inject(TasksStore);
  private readonly tasksService = inject(TasksService);
  private readonly translate = inject(TranslateService);

  getFrequencyLabel(
    frequency: 'daily' | null | undefined,
    recurrenceDays: number | null | undefined,
  ): string {
    if (frequency === 'daily') {
      const days = recurrenceDays ?? ALL_DAYS;
      if (days === ALL_DAYS) return this.translate.instant('today.frequency.every_day');
      if (days === WEEKDAYS) return this.translate.instant('today.frequency.mon_fri');
      return this.translate.instant('today.frequency.custom');
    }
    return this.translate.instant('today.frequency.label');
  }

  toggleDay(current: number | null, bit: number): number {
    return toggleDayBit(current, bit);
  }

  isDaySelected(current: number | null, bit: number): boolean {
    return isDayBitSelected(current, bit);
  }

  /**
   * Time and duration are sent only when they carry a value or clear a stored one,
   * so plain tasks keep saving on a database without those columns.
   */
  buildTaskDto(formValue: Omit<TaskFormValue, 'subtasks'>, editingTask: Task | null = null): CreateTaskDto {
    const time = formValue.scheduled_time ?? null;
    const duration = formValue.duration_minutes ?? null;

    return {
      title: formValue.title,
      description: formValue.description,
      due_date: formValue.due_date,
      frequency: formValue.frequency,
      recurrence_days: formValue.recurrence_days,
      priority: formValue.priority,
      tag: formValue.tag,
      is_completed: formValue.is_completed,
      ...(time !== null || editingTask?.scheduled_time ? { scheduled_time: time } : {}),
      ...(duration !== null || editingTask?.duration_minutes ? { duration_minutes: duration } : {}),
    };
  }

  async save(formValue: TaskFormValue, editingTask: Task | null): Promise<Task> {
    const { subtasks, ...rest } = formValue;
    const dto = this.buildTaskDto(rest, editingTask);

    if (editingTask) {
      await this.store.updateTask(editingTask.id, dto);
      const newSubtasks = subtasks.filter(s => s.id === null);
      await this.createSubtasks(editingTask.id, newSubtasks);
      this.store.setEditingTask(null);
      return { ...editingTask, ...dto } as Task;
    }

    const task = await this.store.createTask(dto);
    await this.createSubtasks(task.id, subtasks);
    return task;
  }

  async createSubtasks(parentId: string, subtasks: SubtaskFormValue[]): Promise<void> {
    const nonBlank = subtasks.filter(s => s.title?.trim().length > 0);
    for (const sub of nonBlank) {
      await this.tasksService.createTask({
        title: sub.title.trim(),
        parent_id: parentId,
        is_completed: sub.is_completed,
      });
    }
  }

  async deleteSubtask(id: string): Promise<void> {
    await this.tasksService.deleteTask(id);
  }

  async toggleSubtaskCompletion(id: string, isCompleted: boolean): Promise<Task> {
    return this.tasksService.updateTask(id, { is_completed: isCompleted });
  }
}
