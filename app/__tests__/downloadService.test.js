/**
 * Tests for Download Service utility functions.
 * Tests sanitizeFilename and formatFileSize (pure functions that don't need RN modules).
 */

import { sanitizeFilename, formatFileSize } from '../src/services/downloadService';

describe('Download Service Utilities', () => {
  describe('sanitizeFilename', () => {
    test('preserves valid filenames', () => {
      expect(sanitizeFilename('video.mp4')).toBe('video.mp4');
      expect(sanitizeFilename('my_video.mp4')).toBe('my_video.mp4');
    });

    test('removes dangerous characters', () => {
      const result = sanitizeFilename('video:with*bad<chars>.mp4');
      expect(result).not.toContain(':');
      expect(result).not.toContain('*');
      expect(result).not.toContain('<');
      expect(result).not.toContain('>');
      expect(result).toContain('.mp4');
    });

    test('replaces spaces with underscores', () => {
      expect(sanitizeFilename('my cool video.mp4')).toBe('my_cool_video.mp4');
    });

    test('collapses multiple underscores', () => {
      expect(sanitizeFilename('a___b___c.mp4')).toBe('a_b_c.mp4');
    });

    test('adds .mp4 extension if missing', () => {
      const result = sanitizeFilename('video_without_ext');
      expect(result).toMatch(/\.mp4$/);
    });

    test('preserves video extensions', () => {
      expect(sanitizeFilename('video.webm')).toBe('video.webm');
      expect(sanitizeFilename('video.mkv')).toBe('video.mkv');
      expect(sanitizeFilename('video.mov')).toBe('video.mov');
    });

    test('handles empty/null input', () => {
      expect(sanitizeFilename('')).toBe('video.mp4');
      expect(sanitizeFilename(null)).toBe('video.mp4');
      expect(sanitizeFilename(undefined)).toBe('video.mp4');
    });

    test('truncates very long filenames', () => {
      const longName = 'a'.repeat(300) + '.mp4';
      const result = sanitizeFilename(longName);
      expect(result.length).toBeLessThanOrEqual(200);
      expect(result).toMatch(/\.mp4$/);
    });

    test('removes leading dots', () => {
      const result = sanitizeFilename('..hidden.mp4');
      expect(result).not.toMatch(/^\./);
    });
  });

  describe('formatFileSize', () => {
    test('formats bytes', () => {
      expect(formatFileSize(500)).toBe('500 B');
    });

    test('formats kilobytes', () => {
      expect(formatFileSize(1024)).toBe('1.0 KB');
      expect(formatFileSize(2048)).toBe('2.0 KB');
    });

    test('formats megabytes', () => {
      expect(formatFileSize(1024 * 1024)).toBe('1.0 MB');
      expect(formatFileSize(5.5 * 1024 * 1024)).toBe('5.5 MB');
    });

    test('formats gigabytes', () => {
      expect(formatFileSize(1024 * 1024 * 1024)).toBe('1.0 GB');
    });

    test('handles zero and negative', () => {
      expect(formatFileSize(0)).toBe('0 B');
      expect(formatFileSize(-1)).toBe('0 B');
      expect(formatFileSize(null)).toBe('0 B');
    });
  });
});
