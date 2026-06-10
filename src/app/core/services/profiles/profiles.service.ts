import { Injectable } from '@angular/core';
import { supabase } from '../../api/supabase.client';
import { Tables, TablesUpdate } from '../../../shared/types/database.types';

type Profile = Tables<'profiles'>;

@Injectable({ providedIn: 'root' })
export class ProfilesService {
  async getProfile(): Promise<Profile> {
    const { data, error } = await supabase.from('profiles').select('*').single();
    if (error) throw error;
    return data;
  }

  async updateProfile(updates: TablesUpdate<'profiles'>): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
}
