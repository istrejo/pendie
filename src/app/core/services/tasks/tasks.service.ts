import { inject, Injectable } from '@angular/core';
import { supabase } from '../../api/supabase.client';
import { Tables, TablesInsert } from '../../../shared/types/database.types';
import { AuthStore } from '../../../store/auth.store';

export type Task = Tables<'tasks'> & { subtasks?: Task[] | null };

export type CreateTaskDto = Pick<
  TablesInsert<'tasks'>,
  'title' | 'description' | 'priority' | 'due_date' | 'frequency' | 'recurrence_days' | 'tag' | 'parent_id' | 'category_id' | 'position' | 'is_completed' | 'scheduled_time' | 'duration_minutes'
>;

const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

@Injectable({ providedIn: 'root' })
export class TasksService {
  private authStore = inject(AuthStore);

  private get userId(): string {
    const id = this.authStore.userId();
    if (!id) throw new Error('Not authenticated');
    return id;
  }
  async getTasksForDate(date: Date): Promise<Task[]> {
    const dateStr = toLocalDateString(date);
    const { data, error } = await supabase.rpc('get_tasks_for_date' as never, { p_date: dateStr } as never);
    if (error) throw error;
    return (data as Task[]) ?? [];
  }

  async toggleCompletion(taskId: string, currentState: boolean): Promise<void> {
    const { error } = await supabase
      .from('tasks')
      .update({
        is_completed: !currentState,
        completed_at: !currentState ? new Date().toISOString() : null,
      })
      .eq('id', taskId);

    if (error) throw error;
  }

  async createTask(dto: CreateTaskDto): Promise<Task> {
    const { data, error } = await supabase
      .from('tasks')
      .insert({ ...dto, user_id: this.userId })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task> {
    const { subtasks: _, ...dbUpdates } = updates;
    const { data, error } = await supabase
      .from('tasks')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async deleteTask(id: string): Promise<void> {
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if (error) throw error;
  }

  async reorderTasks(updates: Array<{ id: string; position: number }>): Promise<void> {
    const results = await Promise.all(
      updates.map(u => supabase.from('tasks').update({ position: u.position }).eq('id', u.id))
    );
    const failure = results.find(r => r.error);
    if (failure?.error) throw failure.error;
  }
}
