import { inject, Injectable } from '@angular/core';
import { supabase } from '../../api/supabase.client';
import { Tables, TablesInsert } from '../../../shared/types/database.types';
import { AuthStore } from '../../../store/auth.store';

type Habit = Tables<'habits'>;

export interface HabitWithCompletion extends Habit {
  completed: boolean;
  logId: string | null;
}

export type CreateHabitDto = Pick<TablesInsert<'habits'>, 'title' | 'color' | 'frequency' | 'description' | 'scheduled_time' | 'category_id'>;

function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

@Injectable({ providedIn: 'root' })
export class HabitsService {
  private authStore = inject(AuthStore);

  private get userId(): string {
    const id = this.authStore.userId();
    if (!id) throw new Error('Not authenticated');
    return id;
  }
  async getHabitsForDate(date: Date): Promise<HabitWithCompletion[]> {
    const dateStr = toLocalDateString(date);

    const [habitsRes, logsRes] = await Promise.all([
      supabase.from('habits').select('*').eq('is_active', true).order('created_at', { ascending: true }),
      supabase.from('habit_logs').select('id, habit_id').eq('completed_date', dateStr),
    ]);

    if (habitsRes.error) throw habitsRes.error;
    if (logsRes.error) throw logsRes.error;

    const logMap = new Map((logsRes.data ?? []).map((l) => [l.habit_id, l.id]));

    return (habitsRes.data ?? []).map((habit) => ({
      ...habit,
      completed: logMap.has(habit.id),
      logId: logMap.get(habit.id) ?? null,
    }));
  }

  async toggleCompletion(habitId: string, date: Date, notes?: string): Promise<void> {
    const dateStr = toLocalDateString(date);
    const { data: existing } = await supabase
      .from('habit_logs')
      .select('id')
      .eq('habit_id', habitId)
      .eq('completed_date', dateStr)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase.from('habit_logs').delete().eq('id', existing.id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('habit_logs')
        .insert({ habit_id: habitId, user_id: this.userId, completed_date: dateStr, notes });
      if (error) throw error;
    }
  }

  async createHabit(dto: CreateHabitDto): Promise<Habit> {
    const { data, error } = await supabase
      .from('habits')
      .insert({ ...dto, user_id: this.userId })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateHabit(id: string, updates: Partial<Habit>): Promise<Habit> {
    const { data, error } = await supabase
      .from('habits')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async deactivateHabit(id: string): Promise<void> {
    const { error } = await supabase.from('habits').update({ is_active: false }).eq('id', id);
    if (error) throw error;
  }
}
