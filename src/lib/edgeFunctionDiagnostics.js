import { supabase } from './customSupabaseClient';

/**
 * Diagnostic utility to test Supabase Edge Function connectivity
 */
export const testEdgeFunctionConnection = async () => {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || import.meta.env.REACT_APP_SUPABASE_URL;
  
  console.log('--- Edge Function Diagnostics ---');
  console.log('[Diagnostics] Testing Supabase Edge Functions connection...');
  console.log('[Diagnostics] Supabase URL configured:', supabaseUrl ? 'Yes' : 'No');
  console.log('[Diagnostics] Network Online:', navigator.onLine);

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    console.log('[Diagnostics] Auth Session Active:', !!sessionData?.session);

    // Attempting to invoke a non-mutating/safe function to test connectivity
    // Using a dummy rentalId to match expected signature without causing execution side-effects
    const { data, error } = await supabase.functions.invoke('check-payment-status', {
      body: { 
        rentalId: '00000000-0000-0000-0000-000000000000',
        test_mode: true, 
        diagnostic_ping: true 
      }
    });

    if (error) {
      console.error('[Diagnostics] Edge Function returned error:', error);
      return { isConnected: false, url: supabaseUrl, error: error.message };
    }

    console.log('[Diagnostics] Edge Function success. Received data:', data);
    return { isConnected: true, url: supabaseUrl, error: null };
  } catch (err) {
    console.error('[Diagnostics] FunctionsFetchError:', err.message);
    return { isConnected: false, url: supabaseUrl, error: err.message };
  }
};

// Expose globally for browser console debugging
if (typeof window !== 'undefined') {
  window.testEdgeFunctionConnection = testEdgeFunctionConnection;
}