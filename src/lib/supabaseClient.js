import { createClient } from '@supabase/supabase-js';

// These two values come from the ".env" file in the project root.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(
  SUPABASE_URL && SUPABASE_KEY && !SUPABASE_URL.includes('YOUR_PROJECT_ID') && !SUPABASE_KEY.includes('YOUR_ANON')
);

// Only the public (anon / publishable) key is used here. NEVER put the service_role key in React.
export const supabase = createClient(
  isConfigured ? SUPABASE_URL : 'https://placeholder.supabase.co',
  isConfigured ? SUPABASE_KEY : 'placeholder-key'
);
