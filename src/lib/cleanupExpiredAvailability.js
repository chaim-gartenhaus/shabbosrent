import { supabase } from './customSupabaseClient';

/**
 * Triggers the cleanup of expired availability records.
 * This function invokes a Supabase Edge Function to perform the actual database updates securely.
 * 
 * @returns {Promise<{success: boolean, count: number, error: any}>}
 */
export const cleanupExpiredAvailability = async () => {
  try {
    const { data, error } = await supabase.functions.invoke('cleanup-expired-availability', {
      method: 'POST',
    });

    if (error) {
      console.error('Error invoking cleanup function:', error);
      return { success: false, count: 0, error };
    }

    return { 
      success: true, 
      count: data?.count || 0,
      message: data?.message 
    };
  } catch (err) {
    console.error('Unexpected error during cleanup:', err);
    return { success: false, count: 0, error: err };
  }
};