import { useEffect, useCallback, useRef } from 'react';
import { useNavigate, useBlocker } from 'react-router-dom';

/**
 * Warn users before navigating away with unsaved changes
 * @param {boolean} isDirty - Whether form has unsaved changes
 * @param {string} message - Custom warning message (optional)
 */
export const useUnsavedChangesWarning = (isDirty, message = 'יש לך שינויים שלא נשמרו. האם אתה בטוח שברצונך לעזוב?') => {
  const isDirtyRef = useRef(isDirty);

  // Update ref on every render to avoid stale closure
  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  // Browser beforeunload event (page refresh, close tab, etc.)
  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (isDirtyRef.current) {
        event.preventDefault();
        event.returnValue = message; // Chrome requires returnValue to be set
        return message; // Some browsers use return value
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [message]);

  // React Router navigation blocking
  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) => {
        // Block navigation if dirty and locations are different
        return isDirtyRef.current && currentLocation.pathname !== nextLocation.pathname;
      },
      []
    )
  );

  // Handle React Router blocker state
  useEffect(() => {
    if (blocker.state === 'blocked') {
      const shouldProceed = window.confirm(message);
      if (shouldProceed) {
        blocker.proceed();
      } else {
        blocker.reset();
      }
    }
  }, [blocker, message]);

  return null;
};