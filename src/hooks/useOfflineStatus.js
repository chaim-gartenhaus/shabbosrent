import { useState, useEffect } from 'react';

export function useOfflineStatus() {
  // Add fallback for browsers/environments where navigator might not be available immediately
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' && navigator !== null ? !navigator.onLine : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOffline;
}