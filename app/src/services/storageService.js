/**
 * Storage Service
 * Handles persistent storage for download history and app settings.
 * Uses @react-native-async-storage for key-value persistence.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  DOWNLOAD_HISTORY: '@vd_download_history',
  SETTINGS: '@vd_settings',
};

const MAX_HISTORY_ITEMS = 100;

const DEFAULT_SETTINGS = {
  cobaltInstance: 'https://api.cobalt.tools',
  defaultQuality: '1080',
  downloadMode: 'auto',
};

// ─── Download History ───────────────────────────────────────────

/**
 * Gets the download history.
 * @returns {Promise<Array>} List of download records.
 */
export async function getDownloadHistory() {
  try {
    const data = await AsyncStorage.getItem(KEYS.DOWNLOAD_HISTORY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error reading download history:', error);
    return [];
  }
}

/**
 * Adds a download record to history.
 * @param {object} record - Download record.
 * @param {string} record.url - Original video URL.
 * @param {string} record.platform - Platform name.
 * @param {string} record.filename - Downloaded filename.
 * @param {number} [record.size] - File size in bytes.
 * @param {string} [record.status] - 'completed' | 'failed'.
 * @returns {Promise<void>}
 */
export async function addToHistory(record) {
  try {
    const history = await getDownloadHistory();
    const newRecord = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      status: 'completed',
      ...record,
    };

    // Prepend new record and limit size
    const updated = [newRecord, ...history].slice(0, MAX_HISTORY_ITEMS);
    await AsyncStorage.setItem(KEYS.DOWNLOAD_HISTORY, JSON.stringify(updated));
    return newRecord;
  } catch (error) {
    console.error('Error saving to history:', error);
  }
}

/**
 * Clears the entire download history.
 * @returns {Promise<void>}
 */
export async function clearHistory() {
  try {
    await AsyncStorage.setItem(KEYS.DOWNLOAD_HISTORY, JSON.stringify([]));
  } catch (error) {
    console.error('Error clearing history:', error);
  }
}

/**
 * Removes a single item from history by ID.
 * @param {string} id - Record ID.
 * @returns {Promise<void>}
 */
export async function removeFromHistory(id) {
  try {
    const history = await getDownloadHistory();
    const updated = history.filter(item => item.id !== id);
    await AsyncStorage.setItem(KEYS.DOWNLOAD_HISTORY, JSON.stringify(updated));
  } catch (error) {
    console.error('Error removing from history:', error);
  }
}

// ─── Settings ───────────────────────────────────────────────────

/**
 * Gets app settings.
 * @returns {Promise<object>}
 */
export async function getSettings() {
  try {
    const data = await AsyncStorage.getItem(KEYS.SETTINGS);
    return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : { ...DEFAULT_SETTINGS };
  } catch (error) {
    console.error('Error reading settings:', error);
    return { ...DEFAULT_SETTINGS };
  }
}

/**
 * Saves app settings.
 * @param {object} settings - Settings to save (merged with existing).
 * @returns {Promise<void>}
 */
export async function saveSettings(settings) {
  try {
    const current = await getSettings();
    const updated = { ...current, ...settings };
    await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(updated));
    return updated;
  } catch (error) {
    console.error('Error saving settings:', error);
  }
}

/**
 * Resets settings to defaults.
 * @returns {Promise<object>}
 */
export async function resetSettings() {
  try {
    await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    return { ...DEFAULT_SETTINGS };
  } catch (error) {
    console.error('Error resetting settings:', error);
    return { ...DEFAULT_SETTINGS };
  }
}

export { DEFAULT_SETTINGS, KEYS };
