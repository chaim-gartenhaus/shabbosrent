import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';

const CLEANUP_THROTTLE_KEY = 'last_availability_cleanup';
const THROTTLE_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

export const useAvailabilityCleanup = () => {
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const { toast } = useToast();
  const hasRunRef = useRef(false);

  const shouldRunCleanup = useCallback(() => {
    try {
      const lastCleanup = localStorage.getItem(CLEANUP_THROTTLE_KEY);
      if (!lastCleanup) return true;

      const lastCleanupTime = parseInt(lastCleanup, 10);
      const now = Date.now();
      const timeSinceLastCleanup = now - lastCleanupTime;

      return timeSinceLastCleanup >= THROTTLE_INTERVAL_MS;
    } catch (e) {
      console.error('[AvailabilityCleanup] Error checking throttle:', e);
      return false;
    }
  }, []);

  const updateLastCleanupTime = useCallback(() => {
    try {
      localStorage.setItem(CLEANUP_THROTTLE_KEY, Date.now().toString());
    } catch (e) {
      console.error('[AvailabilityCleanup] Error updating throttle timestamp:', e);
    }
  }, []);

  const cleanup = useCallback(async (silent = false) => {
    // Prevent concurrent cleanups
    if (isCleaningUp) {
      console.log('[AvailabilityCleanup] Cleanup already in progress, skipping...');
      return;
    }

    // Prevent multiple runs in the same component lifecycle
    if (hasRunRef.current) {
      console.log('[AvailabilityCleanup] Already ran in this lifecycle, skipping...');
      return;
    }

    // Check throttle - don't run if executed recently
    if (!shouldRunCleanup()) {
      console.log('[AvailabilityCleanup] Throttled - cleanup ran recently, skipping...');
      return;
    }
    
    setIsCleaningUp(true);
    hasRunRef.current = true;
    const functionName = 'cleanup-expired-availability';
    
    try {
      console.log(`[AvailabilityCleanup] Invoking Edge Function: ${functionName}`);
      
      const { data, error } = await supabase.functions.invoke(functionName, {
        method: 'POST',
        body: JSON.stringify({}), 
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (error) {
        console.error(`[AvailabilityCleanup] Invocation Failed:`, {
          message: error.message,
          name: error.name,
          context: error.context
        });
        throw error;
      }

      console.log(`[AvailabilityCleanup] Success:`, data);

      // Update throttle timestamp on successful cleanup
      updateLastCleanupTime();

      if (!silent && data?.cleanedCount > 0) {
        toast({
          title: "רענון נתונים",
          description: `הוסרו ${data.cleanedCount} תאריכים שחלפו`,
        });
      }
      
      return data;

    } catch (err) {
      console.error(`[AvailabilityCleanup] Critical Error in hook:`, err);
      
      if (!silent) {
        toast({
          variant: "destructive",
          title: "שגיאה ברענון נתונים",
          description: "לא ניתן היה לנקות תאריכים ישנים. אנא נסה שוב מאוחר יותר.",
        });
      }
      throw err;
    } finally {
      setIsCleaningUp(false);
    }
  }, [toast, isCleaningUp, shouldRunCleanup, updateLastCleanupTime]);

  return { cleanup, isCleaningUp };
};