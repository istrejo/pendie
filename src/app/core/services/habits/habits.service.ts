import { inject, Injectable } from '@angular/core';
import { supabase } from '../../api/supabase.client';
import { Tables, TablesInsert } from '../../../shared/types/database.types';
import { AuthStore } from '../../../store/auth.store';
import { DAY_BIT_BY_WEEKDAY_INDEX, isDaySelected } from '../../../shared/utils/recurrence-days.util';

type Habit = Tables<'habits'>;

export interface HabitWithCompletion extends Habit {
  completed: boolean;
  logId: string | null;
}

export interface WeekDay { day: string; pct: number; }

export type CreateHabitDto = Pick<TablesInsert<'habits'>, 'title' | 'color' | 'recurrence_days' | 'description' | 'scheduled_time' | 'category_id'>;

function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const WEEK_DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function buildWeekDays(startDate: Date): { day: string; dateStr: string }[] {
  return WEEK_DAY_LABELS.map((day, i) => {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    return { day, dateStr: toLocalDateString(d) };
  });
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

  async getWeeklyProgress(startDate: Date, endDate: Date): Promise<WeekDay[]> {
    const start = toLocalDateString(startDate);
    const end = toLocalDateString(endDate);

    const habitsRes = await supabase.from('habits').select('id, recurrence_days').eq('is_active', true);
    const habits = habitsRes.data ?? [];
    const activeIds = habits.map(h => h.id);

    if (activeIds.length === 0) return WEEK_DAY_LABELS.map(day => ({ day, pct: 0 }));

    const logsRes = await supabase
      .from('habit_logs')
      .select('completed_date')
      .gte('completed_date', start)
      .lte('completed_date', end)
      .in('habit_id', activeIds);

    const countByDate = new Map<string, number>();
    for (const log of logsRes.data ?? []) {
      countByDate.set(log.completed_date, (countByDate.get(log.completed_date) ?? 0) + 1);
    }

    return buildWeekDays(startDate).map(({ day, dateStr }) => {
      const dayBit = DAY_BIT_BY_WEEKDAY_INDEX[new Date(`${dateStr}T00:00:00`).getDay()];
      const scheduledCount = habits.filter(h => isDaySelected(h.recurrence_days, dayBit)).length;
      return {
        day,
        pct: scheduledCount === 0 ? 0 : Math.round(((countByDate.get(dateStr) ?? 0) / scheduledCount) * 100),
      };
    });
  }
}
