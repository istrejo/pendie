import { inject, Injectable } from '@angular/core';
import { supabase } from '../../api/supabase.client';
import { Tables, TablesInsert } from '../../../shared/types/database.types';
import { AuthStore } from '../../../store/auth.store';

type Category = Tables<'categories'>;

export type CreateCategoryDto = Pick<TablesInsert<'categories'>, 'name' | 'color' | 'icon'>;

@Injectable({ providedIn: 'root' })
export class CategoriesService {
  private authStore = inject(AuthStore);

  private get userId(): string {
    const id = this.authStore.userId();
    if (!id) throw new Error('Not authenticated');
    return id;
  }

  async getCategories(): Promise<Category[]> {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;
    return data ?? [];
  }

  async createCategory(dto: CreateCategoryDto): Promise<Category> {
    const { data, error } = await supabase
      .from('categories')
      .insert({ ...dto, user_id: this.userId })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateCategory(id: string, updates: Partial<Category>): Promise<Category> {
    const { data, error } = await supabase
      .from('categories')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async deleteCategory(id: string): Promise<void> {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw error;
  }
}
