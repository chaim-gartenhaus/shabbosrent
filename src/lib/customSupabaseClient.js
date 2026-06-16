import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://pehpnqfqtrpvknnxtgpm.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBlaHBucWZxdHJwdmtubnh0Z3BtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzYxODIsImV4cCI6MjA4Mjg1MjE4Mn0.auf6MyPLcTcrPqvZXnbsPczbHFN7Ehc3lyPsPvI7qos';

const customSupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

export default customSupabaseClient;

export { 
    customSupabaseClient,
    customSupabaseClient as supabase,
};
