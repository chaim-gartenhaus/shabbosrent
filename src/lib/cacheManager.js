// Cache management utilities
const CACHE_NAME = 'dira7-v1';

export const cacheManager = {
  // Clear all caches
  clearAll: async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map(key => caches.delete(key)));
      console.log('All caches cleared');
      return true;
    } catch (error) {
      console.error('Error clearing caches:', error);
      return false;
    }
  },

  // Check if current page is cached
  isCurrentPageCached: async () => {
    try {
      const cache = await caches.open(CACHE_NAME);
      const response = await cache.match(window.location.href);
      return !!response;
    } catch (error) {
      return false;
    }
  },

  // Get cache storage estimate
  getUsage: async () => {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      return {
        usage: estimate.usage,
        quota: estimate.quota,
        usageDetails: estimate.usageDetails
      };
    }
    return null;
  }
};