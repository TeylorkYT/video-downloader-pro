/**
 * Platform Detector Utility
 * Returns visual metadata (colors, icons, labels) for each supported platform.
 * Uses Unicode emoji as icons to avoid external icon dependencies.
 */

const PLATFORM_INFO = {
  youtube: {
    name: 'YouTube',
    color: '#FF0000',
    bgColor: '#FF000020',
    icon: '▶️',
    domain: 'youtube.com',
  },
  facebook: {
    name: 'Facebook',
    color: '#1877F2',
    bgColor: '#1877F220',
    icon: '📘',
    domain: 'facebook.com',
  },
  tiktok: {
    name: 'TikTok',
    color: '#00F2EA',
    bgColor: '#00F2EA20',
    icon: '🎵',
    domain: 'tiktok.com',
  },
  instagram: {
    name: 'Instagram',
    color: '#E4405F',
    bgColor: '#E4405F20',
    icon: '📷',
    domain: 'instagram.com',
  },
  twitter: {
    name: 'Twitter / X',
    color: '#1DA1F2',
    bgColor: '#1DA1F220',
    icon: '🐦',
    domain: 'x.com',
  },
  reddit: {
    name: 'Reddit',
    color: '#FF4500',
    bgColor: '#FF450020',
    icon: '🔴',
    domain: 'reddit.com',
  },
  vimeo: {
    name: 'Vimeo',
    color: '#1AB7EA',
    bgColor: '#1AB7EA20',
    icon: '🎬',
    domain: 'vimeo.com',
  },
  pinterest: {
    name: 'Pinterest',
    color: '#BD081C',
    bgColor: '#BD081C20',
    icon: '📌',
    domain: 'pinterest.com',
  },
  dailymotion: {
    name: 'Dailymotion',
    color: '#0066DC',
    bgColor: '#0066DC20',
    icon: '📺',
    domain: 'dailymotion.com',
  },
};

/**
 * Gets display info for a platform.
 * @param {string} platformKey - Platform identifier (e.g., 'youtube').
 * @returns {object|null} Platform display info or null.
 */
export function getPlatformInfo(platformKey) {
  if (!platformKey) return null;
  return PLATFORM_INFO[platformKey] || null;
}

/**
 * Gets all platforms with their display info.
 * @returns {object}
 */
export function getAllPlatforms() {
  return PLATFORM_INFO;
}

export default PLATFORM_INFO;
