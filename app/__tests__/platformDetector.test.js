/**
 * Tests for Platform Detector
 */

import { getPlatformInfo, getAllPlatforms } from '../src/utils/platformDetector';

describe('Platform Detector', () => {
  describe('getPlatformInfo', () => {
    test('returns info for all supported platforms', () => {
      const platforms = ['youtube', 'facebook', 'tiktok', 'instagram', 'twitter', 'reddit', 'vimeo', 'pinterest', 'dailymotion'];

      platforms.forEach(platform => {
        const info = getPlatformInfo(platform);
        expect(info).not.toBeNull();
        expect(info.name).toBeTruthy();
        expect(info.color).toBeTruthy();
        expect(info.icon).toBeTruthy();
      });
    });

    test('returns null for unknown platform', () => {
      expect(getPlatformInfo('unknown')).toBeNull();
      expect(getPlatformInfo(null)).toBeNull();
      expect(getPlatformInfo('')).toBeNull();
    });

    test('YouTube info has correct properties', () => {
      const info = getPlatformInfo('youtube');
      expect(info.name).toBe('YouTube');
      expect(info.color).toBe('#FF0000');
      expect(info.icon).toBeTruthy();
    });

    test('each platform has required fields', () => {
      const allPlatforms = getAllPlatforms();
      Object.entries(allPlatforms).forEach(([key, info]) => {
        expect(info).toHaveProperty('name');
        expect(info).toHaveProperty('color');
        expect(info).toHaveProperty('bgColor');
        expect(info).toHaveProperty('icon');
        expect(info).toHaveProperty('domain');
      });
    });
  });

  describe('getAllPlatforms', () => {
    test('returns object with all platforms', () => {
      const all = getAllPlatforms();
      expect(Object.keys(all).length).toBeGreaterThanOrEqual(9);
      expect(all).toHaveProperty('youtube');
      expect(all).toHaveProperty('facebook');
      expect(all).toHaveProperty('tiktok');
    });
  });
});
