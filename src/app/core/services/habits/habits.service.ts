import { inject, Injectable } from '@angular/core';
import { supabase } from '../../api/supabase.client';
import { Tables, TablesInsert } from '../../../shared/types/database.types';
import { AuthStore } from '../../../store/auth.store';
import { toLocalDateString } from '../../../shared/utils/time.util';
import { DAY_BIT_BY_WEEKDAY_INDEX, isDaySelected } from '../../../shared/utils/recurrence-days.util';

type Habit = Tables<'habits'>;

export interface HabitWithCompletion extends Habit {
  completed: boolean;
  logId: string | null;
}

export interface HabitWeek extends Habit {
  /** Local dates (YYYY-MM-DD) completed within the requested range. */
  completedDates: string[];
}

export type CreateHabitDto = Pick<TablesInsert<'habits'>, 'title' | 'color' | 'recurrence_days' | 'description' | 'scheduled_time' | 'category_id'>;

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
    const dayBit = DAY_BIT_BY_WEEKDAY_INDEX[date.getDay()];

    const [habitsRes, logsRes] = await Promise.all([
      supabase.from('habits').select('*').eq('is_active', true).order('position', { ascending: true, nullsFirst: false }),
      supabase.from('habit_logs').select('id, habit_id').eq('completed_date', dateStr),
    ]);

    if (habitsRes.error) throw habitsRes.error;
    if (logsRes.error) throw logsRes.error;

    const logMap = new Map((logsRes.data ?? []).map((l) => [l.habit_id, l.id]));

    return (habitsRes.data ?? [])
      .filter((habit) => isDaySelected(habit.recurrence_days, dayBit))
      .map((habit) => ({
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

  async reorderHabits(updates: Array<{ id: string; position: number }>): Promise<void> {
    const results = await Promise.all(
      updates.map(u => supabase.from('habits').update({ position: u.position }).eq('id', u.id))
    );
    const failure = results.find(r => r.error);
    if (failure?.error) throw failure.error;
  }

  async deactivateHabit(id: string): Promise<void> {
    const { error } = await supabase.from('habits').update({ is_active: false }).eq('id', id);
    if (error) throw error;
  }

  /** Every active habit, whatever its days, with its completions in the range. */
  async getWeek(startDate: Date, endDate: Date): Promise<HabitWeek[]> {
    const [habitsRes, logsRes] = await Promise.all([
      supabase.from('habits').select('*').eq('is_active', true).order('position', { ascending: true, nullsFirst: false }),
      supabase
        .from('habit_logs')
        .select('habit_id, completed_date')
        .gte('completed_date', toLocalDateString(startDate))
        .lte('completed_date', toLocalDateString(endDate)),
    ]);

    if (habitsRes.error) throw habitsRes.error;
    if (logsRes.error) throw logsRes.error;

    const logs = logsRes.data ?? [];
    return (habitsRes.data ?? []).map((habit) => ({
      ...habit,
      completedDates: logs.filter((log) => log.habit_id === habit.id).map((log) => log.completed_date),
    }));
  }
}
