/**
 * Tests for URL Validator (App-side)
 * Tests the client-side URL validation and platform detection.
 */

import {
  isValidUrl,
  detectPlatform,
  validateVideoUrl,
  getSupportedPlatforms,
} from '../src/utils/urlValidator';

describe('App URL Validator', () => {
  describe('isValidUrl', () => {
    test('accepts valid HTTP/HTTPS URLs', () => {
      expect(isValidUrl('https://youtube.com/watch?v=abc')).toBe(true);
      expect(isValidUrl('http://facebook.com/video')).toBe(true);
    });

    test('rejects empty, null, undefined', () => {
      expect(isValidUrl('')).toBe(false);
      expect(isValidUrl(null)).toBe(false);
      expect(isValidUrl(undefined)).toBe(false);
    });

    test('rejects non-URLs', () => {
      expect(isValidUrl('just some text')).toBe(false);
      expect(isValidUrl('youtube.com')).toBe(false);
    });
  });

  describe('detectPlatform', () => {
    test('detects YouTube', () => {
      expect(detectPlatform('https://www.youtube.com/watch?v=abc')).toBe('youtube');
      expect(detectPlatform('https://youtu.be/abc')).toBe('youtube');
      expect(detectPlatform('https://youtube.com/shorts/abc')).toBe('youtube');
    });

    test('detects Facebook', () => {
      expect(detectPlatform('https://www.facebook.com/user/videos/123')).toBe('facebook');
      expect(detectPlatform('https://fb.watch/abc')).toBe('facebook');
    });

    test('detects TikTok', () => {
      expect(detectPlatform('https://www.tiktok.com/@user/video/123')).toBe('tiktok');
      expect(detectPlatform('https://vm.tiktok.com/abc')).toBe('tiktok');
    });

    test('detects Instagram', () => {
      expect(detectPlatform('https://www.instagram.com/reel/abc')).toBe('instagram');
      expect(detectPlatform('https://www.instagram.com/p/abc')).toBe('instagram');
    });

    test('detects Twitter/X', () => {
      expect(detectPlatform('https://twitter.com/user/status/123')).toBe('twitter');
      expect(detectPlatform('https://x.com/user/status/123')).toBe('twitter');
    });

    test('returns null for unsupported', () => {
      expect(detectPlatform('https://google.com')).toBeNull();
      expect(detectPlatform('not-a-url')).toBeNull();
    });
  });

  describe('validateVideoUrl', () => {
    test('valid YouTube URL returns success', () => {
      const result = validateVideoUrl('https://youtube.com/watch?v=abc');
      expect(result.valid).toBe(true);
      expect(result.platform).toBe('youtube');
    });

    test('empty URL returns error', () => {
      const result = validateVideoUrl('');
      expect(result.valid).toBe(false);
      expect(result.error).toBeTruthy();
    });

    test('unsupported URL returns error', () => {
      const result = validateVideoUrl('https://google.com');
      expect(result.valid).toBe(false);
    });
  });

  describe('getSupportedPlatforms', () => {
    test('returns all platforms', () => {
      const platforms = getSupportedPlatforms();
      expect(platforms).toContain('youtube');
      expect(platforms).toContain('facebook');
      expect(platforms).toContain('tiktok');
      expect(platforms.length).toBeGreaterThanOrEqual(9);
    });
  });
});
