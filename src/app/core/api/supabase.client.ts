import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';
import { Database } from '../../shared/types/database.types';

export const supabase = createClient<Database>(
  environment.supabaseUrl,
  environment.supabaseAnonKey
);
