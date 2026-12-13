/**
 * Tests for URL Validator (Backend)
 * Tests all platform URL patterns and edge cases.
 */

const {
  isValidUrl,
  detectPlatform,
  validateVideoUrl,
  getSupportedPlatforms,
} = require('../utils/urlValidator');

// ─── isValidUrl ─────────────────────────────────────────────────

describe('isValidUrl', () => {
  test('accepts valid HTTP URLs', () => {
    expect(isValidUrl('http://example.com')).toBe(true);
    expect(isValidUrl('https://example.com')).toBe(true);
    expect(isValidUrl('https://www.youtube.com/watch?v=abc123')).toBe(true);
  });

  test('rejects empty/null/undefined inputs', () => {
    expect(isValidUrl('')).toBe(false);
    expect(isValidUrl(null)).toBe(false);
    expect(isValidUrl(undefined)).toBe(false);
  });

  test('rejects non-string inputs', () => {
    expect(isValidUrl(123)).toBe(false);
    expect(isValidUrl({})).toBe(false);
    expect(isValidUrl([])).toBe(false);
    expect(isValidUrl(true)).toBe(false);
  });

  test('rejects non-HTTP protocols', () => {
    expect(isValidUrl('ftp://example.com')).toBe(false);
    expect(isValidUrl('javascript:alert(1)')).toBe(false);
    expect(isValidUrl('file:///etc/passwd')).toBe(false);
  });

  test('rejects plain strings', () => {
    expect(isValidUrl('not a url')).toBe(false);
    expect(isValidUrl('youtube')).toBe(false);
    expect(isValidUrl('www.youtube.com')).toBe(false);
  });

  test('handles whitespace-padded URLs', () => {
    expect(isValidUrl('  https://example.com  ')).toBe(true);
  });
});

// ─── detectPlatform ─────────────────────────────────────────────

describe('detectPlatform', () => {
  // YouTube
  describe('YouTube', () => {
    test('detects standard YouTube URLs', () => {
      expect(detectPlatform('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('youtube');
      expect(detectPlatform('https://youtube.com/watch?v=dQw4w9WgXcQ')).toBe('youtube');
      expect(detectPlatform('http://www.youtube.com/watch?v=abc123')).toBe('youtube');
    });

    test('detects YouTube Shorts', () => {
      expect(detectPlatform('https://www.youtube.com/shorts/abc123')).toBe('youtube');
      expect(detectPlatform('https://youtube.com/shorts/xyz789')).toBe('youtube');
    });

    test('detects youtu.be short links', () => {
      expect(detectPlatform('https://youtu.be/dQw4w9WgXcQ')).toBe('youtube');
      expect(detectPlatform('http://youtu.be/abc123')).toBe('youtube');
    });

    test('detects YouTube embed URLs', () => {
      expect(detectPlatform('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('youtube');
    });

    test('detects YouTube live URLs', () => {
      expect(detectPlatform('https://www.youtube.com/live/abc123')).toBe('youtube');
    });

    test('detects YouTube Music URLs', () => {
      expect(detectPlatform('https://music.youtube.com/watch?v=abc123')).toBe('youtube');
    });
  });

  // Facebook
  describe('Facebook', () => {
    test('detects Facebook video URLs', () => {
      expect(detectPlatform('https://www.facebook.com/user/videos/12345')).toBe('facebook');
      expect(detectPlatform('https://m.facebook.com/user/videos/12345')).toBe('facebook');
    });

    test('detects Facebook Reels', () => {
      expect(detectPlatform('https://www.facebook.com/reel/12345')).toBe('facebook');
      expect(detectPlatform('https://m.facebook.com/reel/67890')).toBe('facebook');
    });

    test('detects fb.watch links', () => {
      expect(detectPlatform('https://fb.watch/abc123')).toBe('facebook');
    });

    test('detects Facebook watch URLs', () => {
      expect(detectPlatform('https://www.facebook.com/watch/?v=12345')).toBe('facebook');
    });

    test('detects Facebook share video URLs', () => {
      expect(detectPlatform('https://www.facebook.com/share/v/abc123')).toBe('facebook');
    });
  });

  // TikTok
  describe('TikTok', () => {
    test('detects TikTok video URLs', () => {
      expect(detectPlatform('https://www.tiktok.com/@user/video/12345')).toBe('tiktok');
    });

    test('detects vm.tiktok.com short links', () => {
      expect(detectPlatform('https://vm.tiktok.com/ZMxyz')).toBe('tiktok');
    });

    test('detects TikTok /t/ short links', () => {
      expect(detectPlatform('https://www.tiktok.com/t/abc123')).toBe('tiktok');
    });
  });

  // Instagram
  describe('Instagram', () => {
    test('detects Instagram post URLs', () => {
      expect(detectPlatform('https://www.instagram.com/p/abc123')).toBe('instagram');
    });

    test('detects Instagram Reel URLs', () => {
      expect(detectPlatform('https://www.instagram.com/reel/abc123')).toBe('instagram');
      expect(detectPlatform('https://www.instagram.com/reels/abc123')).toBe('instagram');
    });

    test('detects Instagram TV URLs', () => {
      expect(detectPlatform('https://www.instagram.com/tv/abc123')).toBe('instagram');
    });
  });

  // Twitter/X
  describe('Twitter/X', () => {
    test('detects Twitter status URLs', () => {
      expect(detectPlatform('https://twitter.com/user/status/12345')).toBe('twitter');
    });

    test('detects X.com status URLs', () => {
      expect(detectPlatform('https://x.com/user/status/12345')).toBe('twitter');
    });
  });

  // Reddit
  describe('Reddit', () => {
    test('detects Reddit post URLs', () => {
      expect(detectPlatform('https://www.reddit.com/r/videos/comments/abc123/title')).toBe('reddit');
    });

    test('detects redd.it short URLs', () => {
      expect(detectPlatform('https://redd.it/abc123')).toBe('reddit');
    });
  });

  // Vimeo
  describe('Vimeo', () => {
    test('detects Vimeo video URLs', () => {
      expect(detectPlatform('https://vimeo.com/12345')).toBe('vimeo');
    });

    test('detects Vimeo player URLs', () => {
      expect(detectPlatform('https://player.vimeo.com/video/12345')).toBe('vimeo');
    });
  });

  // Pinterest
  describe('Pinterest', () => {
    test('detects Pinterest pin URLs', () => {
      expect(detectPlatform('https://www.pinterest.com/pin/12345')).toBe('pinterest');
    });

    test('detects pin.it short URLs', () => {
      expect(detectPlatform('https://pin.it/abc123')).toBe('pinterest');
    });
  });

  // Dailymotion
  describe('Dailymotion', () => {
    test('detects Dailymotion video URLs', () => {
      expect(detectPlatform('https://www.dailymotion.com/video/abc123')).toBe('dailymotion');
    });

    test('detects dai.ly short URLs', () => {
      expect(detectPlatform('https://dai.ly/abc123')).toBe('dailymotion');
    });
  });

  // Unsupported
  describe('Unsupported URLs', () => {
    test('returns null for unsupported platforms', () => {
      expect(detectPlatform('https://www.google.com')).toBeNull();
      expect(detectPlatform('https://www.spotify.com/track/123')).toBeNull();
      expect(detectPlatform('https://www.netflix.com/watch/123')).toBeNull();
    });

    test('returns null for invalid inputs', () => {
      expect(detectPlatform('')).toBeNull();
      expect(detectPlatform(null)).toBeNull();
      expect(detectPlatform('not a url')).toBeNull();
    });
  });
});

// ─── validateVideoUrl ───────────────────────────────────────────

describe('validateVideoUrl', () => {
  test('returns valid=true with platform for supported URLs', () => {
    const result = validateVideoUrl('https://www.youtube.com/watch?v=abc123');
    expect(result.valid).toBe(true);
    expect(result.platform).toBe('youtube');
    expect(result.error).toBeNull();
  });

  test('returns valid=false with error for empty input', () => {
    const result = validateVideoUrl('');
    expect(result.valid).toBe(false);
    expect(result.error).toBeTruthy();
  });

  test('returns valid=false for invalid URL format', () => {
    const result = validateVideoUrl('not-a-url');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('inválido');
  });

  test('returns valid=false for unsupported platforms', () => {
    const result = validateVideoUrl('https://www.google.com');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('no soportada');
  });
});

// ─── getSupportedPlatforms ──────────────────────────────────────

describe('getSupportedPlatforms', () => {
  test('returns array of platform names', () => {
    const platforms = getSupportedPlatforms();
    expect(Array.isArray(platforms)).toBe(true);
    expect(platforms.length).toBeGreaterThan(0);
  });

  test('includes all major platforms', () => {
    const platforms = getSupportedPlatforms();
    expect(platforms).toContain('youtube');
    expect(platforms).toContain('facebook');
    expect(platforms).toContain('tiktok');
    expect(platforms).toContain('instagram');
    expect(platforms).toContain('twitter');
  });
});
