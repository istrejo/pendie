import { inject, Injectable } from '@angular/core';
import { supabase } from '../../api/supabase.client';
import { Tables, TablesInsert } from '../../../shared/types/database.types';
import { AuthStore } from '../../../store/auth.store';

type Task = Tables<'tasks'>;

export type CreateTaskDto = Pick<
  TablesInsert<'tasks'>,
  'title' | 'description' | 'priority' | 'due_date' | 'tag' | 'parent_id' | 'category_id' | 'position'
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

    const [dueOnDate, undated] = await Promise.all([
      supabase
        .from('tasks')
        .select('*')
        .gte('due_date', `${dateStr}T00:00:00`)
        .lte('due_date', `${dateStr}T23:59:59`),
      supabase.from('tasks').select('*').is('due_date', null).is('parent_id', null),
    ]);

    if (dueOnDate.error) throw dueOnDate.error;
    if (undated.error) throw undated.error;

    const combined = [...(dueOnDate.data ?? []), ...(undated.data ?? [])];
    return combined.sort((a, b) => {
      if (a.is_completed !== b.is_completed) return a.is_completed ? 1 : -1;
      const posA = a.position ?? Infinity;
      const posB = b.position ?? Infinity;
      if (posA !== posB) return posA - posB;
      return (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1);
    });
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
    const { data, error } = await supabase
      .from('tasks')
      .update(updates)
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
