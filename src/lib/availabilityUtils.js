import { supabase } from '@/lib/customSupabaseClient';
import { getUpcomingShabbosFromDB } from '@/lib/hebcalUtils';

/**
 * Checks if an apartment is available for the upcoming Shabbat.
 * Uses DB query to determine upcoming Shabbos date.
 * @param {string} apartmentId
 * @returns {Promise<boolean>}
 */
export const isAvailableForUpcomingShabbat = async (apartmentId) => {
  if (!apartmentId) return false;
  
  try {
    // New Logic: Get date from DB - Single Source of Truth
    const upcomingParsha = await getUpcomingShabbosFromDB();
    if (!upcomingParsha || !upcomingParsha.start_date) {
      console.warn('[availabilityUtils] Could not determine upcoming Friday date from DB. upcomingParsha:', upcomingParsha);
      return false;
    }
    
    const dateStr = upcomingParsha.start_date; // The DB column is start_date
    console.log(`[availabilityUtils] Checking availability for apartment ${apartmentId} on date ${dateStr}`);

    // Check availability against this specific date AND verify admin_approved
    const { data, error } = await supabase
      .from('apartment_availability')
      .select('id, apartments!inner(id, admin_approved)')
      .eq('apartment_id', apartmentId)
      .eq('is_available', true)
      .eq('apartments.admin_approved', true)
      .lte('start_date', dateStr)
      .gte('end_date', dateStr)
      .limit(1);

    if (error) {
      console.error('[availabilityUtils] Error checking availability for upcoming Shabbat:', error.message, error.details);
      return false;
    }

    const isAvailable = data && data.length > 0;
    return isAvailable;
  } catch (err) {
    console.error('[availabilityUtils] Unexpected error checking availability:', err.message, err.stack);
    return false;
  }
};