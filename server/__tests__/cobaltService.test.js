/**
 * Tests for Cobalt API Service
 * Tests the extraction logic with mocked fetch responses.
 */

const { extractWithCobalt } = require('../services/cobaltService');

// Mock global fetch
const originalFetch = global.fetch;

function mockFetch(responseData, status = 200) {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      json: () => Promise.resolve(responseData),
      text: () => Promise.resolve(JSON.stringify(responseData)),
    })
  );
}

afterEach(() => {
  global.fetch = originalFetch;
});

describe('extractWithCobalt', () => {
  test('extracts download URL from tunnel response', async () => {
    mockFetch({
      status: 'tunnel',
      url: 'https://cdn.example.com/video.mp4',
      filename: 'test_video.mp4',
    });

    const result = await extractWithCobalt('https://www.youtube.com/watch?v=test');

    expect(result.success).toBe(true);
    expect(result.source).toBe('cobalt');
    expect(result.downloadUrl).toBe('https://cdn.example.com/video.mp4');
    expect(result.filename).toBe('test_video.mp4');
  });

  test('extracts download URL from redirect response', async () => {
    mockFetch({
      status: 'redirect',
      url: 'https://cdn.example.com/video.mp4',
      filename: 'redirect_video.mp4',
    });

    const result = await extractWithCobalt('https://www.youtube.com/watch?v=test');

    expect(result.success).toBe(true);
    expect(result.source).toBe('cobalt');
    expect(result.downloadUrl).toBe('https://cdn.example.com/video.mp4');
  });

  test('handles picker response with multiple options', async () => {
    mockFetch({
      status: 'picker',
      picker: [
        { type: 'video', url: 'https://cdn.example.com/video1.mp4' },
        { type: 'video', url: 'https://cdn.example.com/video2.mp4' },
      ],
      filename: 'picker_video.mp4',
    });

    const result = await extractWithCobalt('https://www.instagram.com/p/test');

    expect(result.success).toBe(true);
    expect(result.downloadUrl).toBe('https://cdn.example.com/video1.mp4');
    expect(result.picker).toHaveLength(2);
  });

  test('handles response with just url field (fallback)', async () => {
    mockFetch({
      url: 'https://cdn.example.com/fallback.mp4',
    });

    const result = await extractWithCobalt('https://example.com/video');

    expect(result.success).toBe(true);
    expect(result.downloadUrl).toBe('https://cdn.example.com/fallback.mp4');
  });

  test('throws on error response from Cobalt', async () => {
    mockFetch({
      status: 'error',
      error: { code: 'content.video.unavailable' },
    });

    await expect(
      extractWithCobalt('https://www.youtube.com/watch?v=invalid')
    ).rejects.toThrow('Cobalt error');
  });

  test('throws on HTTP error status', async () => {
    mockFetch({ error: 'Rate limited' }, 429);

    await expect(
      extractWithCobalt('https://www.youtube.com/watch?v=test')
    ).rejects.toThrow('Cobalt API error');
  });

  test('sends correct headers and body', async () => {
    mockFetch({
      status: 'tunnel',
      url: 'https://cdn.example.com/video.mp4',
    });

    await extractWithCobalt('https://www.youtube.com/watch?v=test', {
      videoQuality: '720',
      downloadMode: 'auto',
    });

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, options] = global.fetch.mock.calls[0];

    expect(url).toContain('/');
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(options.headers['Accept']).toBe('application/json');

    const body = JSON.parse(options.body);
    expect(body.url).toBe('https://www.youtube.com/watch?v=test');
    expect(body.videoQuality).toBe('720');
  });

  test('uses custom cobalt base URL', async () => {
    mockFetch({
      status: 'tunnel',
      url: 'https://cdn.example.com/video.mp4',
    });

    await extractWithCobalt('https://example.com/video', {
      cobaltBaseUrl: 'https://my-cobalt.example.com',
    });

    const [url] = global.fetch.mock.calls[0];
    expect(url).toBe('https://my-cobalt.example.com/');
  });

  test('throws on timeout', async () => {
    global.fetch = jest.fn((_url, options) => {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => resolve({ ok: true, json: () => ({}) }), 5000);
        if (options?.signal) {
          options.signal.addEventListener('abort', () => {
            clearTimeout(timer);
            const err = new Error('The operation was aborted');
            err.name = 'AbortError';
            reject(err);
          });
        }
      });
    });

    await expect(
      extractWithCobalt('https://www.youtube.com/watch?v=test', {
        timeoutMs: 50,
      })
    ).rejects.toThrow('timeout');
  }, 10000);
});
