/**
 * CogniFlow — Cache Manager
 * TTL-based caching layer using chrome.storage.local.
 */

import { CACHE_TTL_MS } from '../shared/constants.js';

/**
 * Builds the cache storage key for a given URL and profile.
 * @param {string} url - The page URL.
 * @param {string} profile - The active profile name.
 * @returns {string} The storage key.
 */
function cacheKey(url, profile) {
  return `cache::${url}::${profile}`;
}

export const CacheManager = {
  /**
   * Retrieves a cached entry for the given URL and profile.
   * Returns null if not found or expired.
   * @param {string} url - The page URL.
   * @param {string} profile - The active profile name.
   * @returns {Promise<object|null>} The cached data or null.
   */
  async get(url, profile) {
    try {
      const key = cacheKey(url, profile);
      const result = await chrome.storage.local.get(key);
      const entry = result[key];

      if (!entry) return null;
      if (Date.now() - entry.timestamp > CACHE_TTL_MS) return null;

      return entry;
    } catch (err) {
      console.error('[CogniFlow] Cache read error:', err);
      return null;
    }
  },

  /**
   * Stores data in the cache for the given URL and profile.
   * @param {string} url - The page URL.
   * @param {string} profile - The active profile name.
   * @param {object} data - The data to cache.
   * @returns {Promise<void>}
   */
  async set(url, profile, data) {
    try {
      const key = cacheKey(url, profile);
      await chrome.storage.local.set({
        [key]: {
          ...data,
          url,
          profile,
          timestamp: Date.now(),
        },
      });
    } catch (err) {
      console.error('[CogniFlow] Cache write error:', err);
    }
  },

  /**
   * Clears all cache entries (keys starting with "cache::").
   * @returns {Promise<void>}
   */
  async clear() {
    try {
      const all = await chrome.storage.local.get(null);
      const cacheKeys = Object.keys(all).filter((k) => k.startsWith('cache::'));
      if (cacheKeys.length > 0) {
        await chrome.storage.local.remove(cacheKeys);
      }
    } catch (err) {
      console.error('[CogniFlow] Cache clear error:', err);
    }
  },

  /**
   * Clears all cache entries for a specific URL.
   * @param {string} url - The page URL to clear cache for.
   * @returns {Promise<void>}
   */
  async clearForUrl(url) {
    try {
      const all = await chrome.storage.local.get(null);
      const keysToRemove = Object.keys(all).filter(
        (k) => k.startsWith('cache::') && k.includes(url)
      );
      if (keysToRemove.length > 0) {
        await chrome.storage.local.remove(keysToRemove);
      }
    } catch (err) {
      console.error('[CogniFlow] Cache clearForUrl error:', err);
    }
  },
};
