/**
 * URL Validator Utility (Mobile App)
 * Validates and identifies video URLs from supported platforms.
 * Mirrors the backend urlValidator but runs client-side for instant feedback.
 */

const PLATFORM_PATTERNS = {
  youtube: [
    /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|shorts\/|embed\/|v\/|live\/))[^\s&]+/i,
    /^(https?:\/\/)?(www\.)?youtu\.be\/[^\s?]+/i,
    /^(https?:\/\/)?(music\.)?youtube\.com\/watch\?v=[^\s&]+/i,
  ],
  facebook: [
    /^(https?:\/\/)?(www\.|m\.|web\.)?facebook\.com\/.+\/(videos|reel|watch)\/.+/i,
    /^(https?:\/\/)?(www\.)?facebook\.com\/watch\/?\?v=\d+/i,
    /^(https?:\/\/)?fb\.watch\/[^\s]+/i,
    /^(https?:\/\/)?(www\.|m\.)?facebook\.com\/reel\/\d+/i,
    /^(https?:\/\/)?(www\.|m\.)?facebook\.com\/share\/[^\s]+/i,
  ],
  tiktok: [
    /^(https?:\/\/)?(www\.|vm\.)?tiktok\.com\/@[^\s\/]+\/video\/\d+/i,
    /^(https?:\/\/)?vm\.tiktok\.com\/[^\s]+/i,
    /^(https?:\/\/)?(www\.)?tiktok\.com\/t\/[^\s]+/i,
  ],
  instagram: [
    /^(https?:\/\/)?(www\.)?instagram\.com\/(p|reel|reels|tv)\/[^\s\/]+/i,
    /^(https?:\/\/)?(www\.)?instagram\.com\/stories\/[^\s\/]+\/\d+/i,
  ],
  twitter: [
    /^(https?:\/\/)?(www\.)?(twitter\.com|x\.com)\/[^\s\/]+\/status\/\d+/i,
  ],
  reddit: [
    /^(https?:\/\/)?(www\.|old\.)?reddit\.com\/r\/[^\s\/]+\/comments\/[^\s\/]+/i,
    /^(https?:\/\/)?redd\.it\/[^\s]+/i,
  ],
  vimeo: [
    /^(https?:\/\/)?(www\.)?vimeo\.com\/\d+/i,
    /^(https?:\/\/)?player\.vimeo\.com\/video\/\d+/i,
  ],
  pinterest: [
    /^(https?:\/\/)?(www\.)?pinterest\.(com|es|co\.uk)\/pin\/\d+/i,
    /^(https?:\/\/)?pin\.it\/[^\s]+/i,
  ],
  dailymotion: [
    /^(https?:\/\/)?(www\.)?dailymotion\.com\/video\/[^\s]+/i,
    /^(https?:\/\/)?dai\.ly\/[^\s]+/i,
  ],
};

export function isValidUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length === 0) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function detectPlatform(url) {
  if (!isValidUrl(url)) return null;
  const trimmed = url.trim();
  for (const [platform, patterns] of Object.entries(PLATFORM_PATTERNS)) {
    for (const pattern of patterns) {
      if (pattern.test(trimmed)) return platform;
    }
  }
  return null;
}

export function validateVideoUrl(url) {
  if (!url || typeof url !== 'string' || url.trim().length === 0) {
    return { valid: false, platform: null, error: 'Pega un enlace de video' };
  }
  if (!isValidUrl(url)) {
    return { valid: false, platform: null, error: 'El enlace no es válido' };
  }
  const platform = detectPlatform(url);
  if (!platform) {
    return {
      valid: false,
      platform: null,
      error: 'Plataforma no soportada',
    };
  }
  return { valid: true, platform, error: null };
}

export function getSupportedPlatforms() {
  return Object.keys(PLATFORM_PATTERNS);
}
