import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Auto-save form drafts to localStorage with debouncing
 * @param {Object} formData - Current form data object
 * @param {string} userId - User ID for draft key scoping
 * @param {boolean} isDirty - Whether form has unsaved changes
 * @param {number} debounceMs - Debounce delay (default: 2500ms)
 * @returns {Object} { draftData, isDraftRestored, clearDraft, savingStatus }
 */
export const useDraftPersistence = (formData, userId, isDirty = false, debounceMs = 2500) => {
  const [savingStatus, setSavingStatus] = useState('idle'); // 'idle' | 'saving' | 'saved'
  const [draftData, setDraftData] = useState(null);
  const [isDraftRestored, setIsDraftRestored] = useState(false);
  
  const saveTimeoutRef = useRef(null);
  const lastSavedRef = useRef(null);
  const storageKey = `apartment_form_draft_${userId}`;

  // Load draft on mount
  useEffect(() => {
    if (!userId) return;

    try {
      const savedDraft = localStorage.getItem(storageKey);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        
        // Validate draft structure
        if (parsed && typeof parsed === 'object' && parsed.timestamp) {
          // Check if draft is less than 7 days old
          const draftAge = Date.now() - parsed.timestamp;
          const sevenDays = 7 * 24 * 60 * 60 * 1000;
          
          if (draftAge < sevenDays) {
            console.log('[useDraftPersistence] Draft restored from localStorage');
            setDraftData(parsed.data);
            setIsDraftRestored(true);
          } else {
            // Draft too old, clear it
            console.log('[useDraftPersistence] Draft expired, clearing');
            localStorage.removeItem(storageKey);
          }
        }
      }
    } catch (error) {
      console.error('[useDraftPersistence] Error loading draft:', error);
      // Corrupted data - clear it
      try {
        localStorage.removeItem(storageKey);
      } catch (clearError) {
        console.error('[useDraftPersistence] Error clearing corrupted draft:', clearError);
      }
    }
  }, [userId, storageKey]);

  // Debounced auto-save
  useEffect(() => {
    // Don't save if no userId, no changes, or formData is empty
    if (!userId || !isDirty || !formData || Object.keys(formData).length === 0) {
      return;
    }

    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Check if data actually changed
    const currentDataString = JSON.stringify(formData);
    if (currentDataString === lastSavedRef.current) {
      return; // No actual changes
    }

    // Set saving status immediately
    setSavingStatus('saving');

    // Debounce the save
    saveTimeoutRef.current = setTimeout(() => {
      // CRITICAL: Declare draftPayload BEFORE try-catch so it's accessible in both blocks
      const draftPayload = {
        data: formData,
        timestamp: Date.now()
      };

      try {
        localStorage.setItem(storageKey, JSON.stringify(draftPayload));
        lastSavedRef.current = currentDataString;
        
        console.log('[useDraftPersistence] Draft auto-saved');
        setSavingStatus('saved');

        // Reset to idle after 2 seconds
        setTimeout(() => {
          setSavingStatus('idle');
        }, 2000);
      } catch (error) {
        console.error('[useDraftPersistence] Error saving draft:', error);
        
        // Handle quota exceeded error
        if (error.name === 'QuotaExceededError') {
          console.warn('[useDraftPersistence] localStorage quota exceeded');
          // Try to clear old drafts
          try {
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
              const key = localStorage.key(i);
              if (key && key.startsWith('apartment_form_draft_') && key !== storageKey) {
                keysToRemove.push(key);
              }
            }
            keysToRemove.forEach(key => localStorage.removeItem(key));
            
            // Retry save after cleanup
            localStorage.setItem(storageKey, JSON.stringify(draftPayload));
            lastSavedRef.current = currentDataString;
            setSavingStatus('saved');
            
            // Reset to idle after 2 seconds
            setTimeout(() => {
              setSavingStatus('idle');
            }, 2000);
          } catch (retryError) {
            console.error('[useDraftPersistence] Failed to save even after cleanup:', retryError);
            setSavingStatus('idle');
          }
        } else {
          setSavingStatus('idle');
        }
      }
    }, debounceMs);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [formData, userId, isDirty, storageKey, debounceMs]);

  // Clear draft function
  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
      setDraftData(null);
      setIsDraftRestored(false);
      lastSavedRef.current = null;
      setSavingStatus('idle');
      console.log('[useDraftPersistence] Draft cleared');
    } catch (error) {
      console.error('[useDraftPersistence] Error clearing draft:', error);
    }
  }, [storageKey]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  return {
    draftData,
    isDraftRestored,
    clearDraft,
    savingStatus
  };
};