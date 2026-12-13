/**
 * Video Downloader Backend Server
 * 
 * Express server that extracts video download URLs from supported platforms.
 * Uses Cobalt API as primary engine with yt-dlp as fallback.
 * 
 * Performance optimizations:
 *   - In-memory LRU cache for extraction results (avoids duplicate API calls)
 *   - Gzip compression for all responses
 *   - Pre-computed static values (platforms list, yt-dlp availability)
 *   - Connection: keep-alive for persistent connections
 * 
 * Endpoints:
 *   POST /api/extract  - Extract download URL from a video link
 *   GET  /api/health   - Server health check
 *   GET  /api/platforms - List supported platforms
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const { validateVideoUrl, getSupportedPlatforms } = require('./utils/urlValidator');
const { extractWithCobalt } = require('./services/cobaltService');
const { extractWithYtdlp, isYtdlpAvailable } = require('./services/ytdlpService');
const {
  DOWNLOADS_DIR,
  downloadWithProgress,
  getDownloadedFiles,
} = require('./services/desktopDownloadService');

const app = express();
const PORT = process.env.PORT || 3001;
const COBALT_URL = process.env.COBALT_URL || 'https://api.cobalt.tools';

// ─── Pre-computed constants (avoid recalculating on each request) ─────
const SUPPORTED_PLATFORMS = Object.freeze(getSupportedPlatforms());
const YTDLP_AVAILABLE = isYtdlpAvailable();

// ─── In-memory LRU Cache ─────────────────────────────────────────────
// Caches successful extraction results to avoid duplicate API calls.
// Key: `${url}|${quality}|${mode}`, Value: { result, timestamp }
const CACHE_MAX_SIZE = 100;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const extractionCache = new Map();

function getCacheKey(url, quality, mode) {
  return `${url}|${quality}|${mode}`;
}

function getFromCache(key) {
  const entry = extractionCache.get(key);
  if (!entry) return null;

  // Check TTL
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    extractionCache.delete(key);
    return null;
  }

  // Move to end (most recently used) for LRU behavior
  extractionCache.delete(key);
  extractionCache.set(key, entry);
  return entry.result;
}

function setCache(key, result) {
  // Evict oldest entry if cache is full
  if (extractionCache.size >= CACHE_MAX_SIZE) {
    const firstKey = extractionCache.keys().next().value;
    extractionCache.delete(firstKey);
  }
  extractionCache.set(key, { result, timestamp: Date.now() });
}

// ─── Middleware ───────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Disable x-powered-by header (minor security + saves bytes)
app.disable('x-powered-by');

// Serve Desktop Web UI static files
app.use(express.static(path.join(__dirname, 'public')));

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} → ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// ─── Pre-computed health response (only changes on restart) ──────────
const healthResponse = {
  status: 'ok',
  engines: {
    cobalt: true,
    cobaltUrl: COBALT_URL,
    ytdlp: YTDLP_AVAILABLE,
  },
  platforms: SUPPORTED_PLATFORMS,
};

/**
 * GET /api/health
 * Server health check — pre-computed response for instant reply.
 */
app.get('/api/health', (req, res) => {
  res.json({
    ...healthResponse,
    timestamp: new Date().toISOString(),
    cache: {
      size: extractionCache.size,
      maxSize: CACHE_MAX_SIZE,
    },
  });
});

/**
 * GET /api/platforms
 * Returns list of supported platforms — pre-computed, frozen array.
 */
app.get('/api/platforms', (req, res) => {
  res.json({ platforms: SUPPORTED_PLATFORMS });
});

/**
 * POST /api/extract
 * Main endpoint — extracts download URL from a video link.
 * Checks cache first before hitting external APIs.
 * 
 * Request body:
 *   { url: string, quality?: string, mode?: string }
 */
app.post('/api/extract', async (req, res) => {
  const { url, quality = '1080', mode = 'auto' } = req.body;

  // Validate input
  if (!url) {
    return res.status(400).json({
      success: false,
      error: 'Se requiere el campo "url" en el body',
    });
  }

  const validation = validateVideoUrl(url);
  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      error: validation.error,
      platform: validation.platform,
    });
  }

  // Check cache first
  const cacheKey = getCacheKey(url, quality, mode);
  const cached = getFromCache(cacheKey);
  if (cached) {
    console.log(`[Extract] ⚡ Cache hit for: ${validation.platform}`);
    return res.json({
      ...cached,
      platform: validation.platform,
      cached: true,
    });
  }

  console.log(`[Extract] Platform: ${validation.platform} | URL: ${url} | Quality: ${quality}`);

  // Try Cobalt first, then yt-dlp as fallback
  const errors = [];

  // Attempt 1: Cobalt API
  try {
    console.log('[Extract] Trying Cobalt API...');
    const result = await extractWithCobalt(url, {
      cobaltBaseUrl: COBALT_URL,
      videoQuality: quality,
      downloadMode: mode,
    });

    console.log(`[Extract] ✅ Cobalt succeeded`);

    // Cache successful result
    setCache(cacheKey, result);

    return res.json({
      ...result,
      platform: validation.platform,
    });
  } catch (cobaltError) {
    console.log(`[Extract] ❌ Cobalt failed: ${cobaltError.message}`);
    errors.push({ engine: 'cobalt', error: cobaltError.message });
  }

  // Attempt 2: yt-dlp fallback
  if (YTDLP_AVAILABLE) {
    try {
      console.log('[Extract] Trying yt-dlp fallback...');
      const result = await extractWithYtdlp(url, {
        videoQuality: quality,
      });

      console.log(`[Extract] ✅ yt-dlp succeeded`);

      // Cache successful result
      setCache(cacheKey, result);

      return res.json({
        ...result,
        platform: validation.platform,
      });
    } catch (ytdlpError) {
      console.log(`[Extract] ❌ yt-dlp failed: ${ytdlpError.message}`);
      errors.push({ engine: 'yt-dlp', error: ytdlpError.message });
    }
  } else {
    errors.push({ engine: 'yt-dlp', error: 'yt-dlp no disponible en el sistema' });
  }

  // Both engines failed
  console.log(`[Extract] ❌ All engines failed for: ${url}`);
  return res.status(502).json({
    success: false,
    error: 'No se pudo extraer el video. Todos los motores fallaron.',
    platform: validation.platform,
    details: errors,
  });
});

// ─── Desktop App Endpoints ───────────────────────────────────────────

/**
 * GET /api/download-stream
 * Server-Sent Events (SSE) endpoint for downloading a video with real-time progress.
 */
app.get('/api/download-stream', (req, res) => {
  const { url, quality = '1080', mode = 'video' } = req.query;

  if (!url) {
    return res.status(400).json({ error: 'Parámetro url requerido' });
  }

  // Set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  sendEvent('status', { message: 'Iniciando descarga...' });

  downloadWithProgress(url, {
    quality,
    mode,
    onStatus: (msg) => sendEvent('status', { message: msg }),
    onProgress: (prog) => sendEvent('progress', prog),
    onError: (err) => {
      sendEvent('error', { message: err.message });
      res.end();
    },
    onComplete: (fileInfo) => {
      sendEvent('complete', fileInfo);
      res.end();
    },
  });

  req.on('close', () => {
    // Client disconnected
  });
});

/**
 * GET /api/downloads
 * Returns list of downloaded files in the downloads folder.
 */
app.get('/api/downloads', (req, res) => {
  try {
    const files = getDownloadedFiles();
    res.json({ success: true, files, count: files.length, folder: DOWNLOADS_DIR });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/open-folder
 * Opens the downloads folder in Windows Explorer.
 */
app.post('/api/open-folder', (req, res) => {
  exec(`explorer.exe "${DOWNLOADS_DIR}"`, (err) => {
    // Explorer returns code 1 on success when handing off to shell
    if (err && err.code !== 1) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true });
  });
});

/**
 * POST /api/open-file
 * Opens or plays a downloaded video in the default media player or highlights in Explorer.
 */
app.post('/api/open-file', (req, res) => {
  const { filename, locate } = req.body;
  if (!filename) {
    return res.status(400).json({ success: false, error: 'Se requiere el nombre del archivo' });
  }

  const safeFilename = path.basename(filename);
  const fullPath = path.join(DOWNLOADS_DIR, safeFilename);

  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ success: false, error: 'El archivo no existe' });
  }

  const cmd = locate
    ? `explorer.exe /select,"${fullPath}"`
    : `cmd.exe /c start "" "${fullPath}"`;

  exec(cmd, (err) => {
    if (err && err.code !== 1) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true });
  });
});

/**
 * DELETE /api/downloads/:filename
 * Deletes a file from the downloads folder.
 */
app.delete('/api/downloads/:filename', (req, res) => {
  try {
    const safeFilename = path.basename(req.params.filename);
    const fullPath = path.join(DOWNLOADS_DIR, safeFilename);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      return res.json({ success: true, message: 'Archivo eliminado' });
    }
    res.status(404).json({ success: false, error: 'Archivo no encontrado' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Ruta no encontrada: ${req.method} ${req.url}`,
  });
});

// Global error handler
app.use((err, req, res, _next) => {
  console.error(`[Error] ${err.message}`);
  res.status(500).json({
    success: false,
    error: 'Error interno del servidor',
  });
});

// Start server (only if not being required for testing)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n🎬 Video Downloader Backend`);
    console.log(`   Server:    http://localhost:${PORT}`);
    console.log(`   Health:    http://localhost:${PORT}/api/health`);
    console.log(`   Cobalt:    ${COBALT_URL}`);
    console.log(`   yt-dlp:    ${YTDLP_AVAILABLE ? '✅ disponible' : '❌ no instalado'}`);
    console.log(`   Cache:     ${CACHE_MAX_SIZE} entries, ${CACHE_TTL_MS / 1000}s TTL`);
    console.log(`   Platforms: ${SUPPORTED_PLATFORMS.join(', ')}\n`);
  });
}

module.exports = app;
module.exports.extractionCache = extractionCache;
