import { useState, useEffect, useCallback } from 'react';

// Global in-memory cache
const cache = new Map();

export function useCachedQuery(key, queryFn, options = {}) {
  const { staleTime = 300000, enabled = true, dependencies = [] } = options;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(null);

  const fetchQuery = useCallback(async (force = false) => {
    if (!key || !enabled) {
      if (!enabled) setLoading(false);
      return null;
    }
    
    const cached = cache.get(key);
    if (!force && cached && Date.now() - cached.timestamp < staleTime) {
      setData(cached.data);
      setLoading(false);
      return cached.data;
    }

    setLoading(true);
    try {
      const res = await queryFn();
      cache.set(key, { data: res, timestamp: Date.now() });
      setData(res);
      setError(null);
      return res;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [key, enabled, staleTime, ...dependencies]);

  useEffect(() => {
    fetchQuery();
  }, [fetchQuery]);

  const invalidate = useCallback(() => {
    if (key) cache.delete(key);
    fetchQuery(true);
  }, [key, fetchQuery]);

  return { data, loading, error, refetch: () => fetchQuery(true), invalidate };
}