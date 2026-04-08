import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://erzrsfqwrrftkfcegzth.supabase.co';
const supabaseAnonKey =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVyenJzZnF3cnJmdGtmY2VnenRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg1NzA0OTIsImV4cCI6MjA2NDE0NjQ5Mn0.6GAAAtUotB0dl_Bp6RhVUgQOThR5Fs_d0fNA3kkBALs';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
