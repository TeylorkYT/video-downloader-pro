const path = require('path');
const fs = require('fs');
const { validateVideoUrl } = require('../utils/urlValidator');
let ytdlp;
try {
  ytdlp = require('yt-dlp-exec');
} catch {
  ytdlp = null;
}

const DOWNLOADS_DIR = path.resolve(__dirname, '../../downloads');

function getNextIndex(destDir = DOWNLOADS_DIR) {
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
    return 1;
  }
  const files = fs.readdirSync(destDir);
  let maxIdx = 0;
  files.forEach(f => {
    const match = f.match(/^(\d+)_/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxIdx) maxIdx = num;
    }
  });
  return maxIdx + 1;
}

/**
 * Downloads a video with real-time progress callbacks.
 */
function downloadWithProgress(url, options = {}) {
  const {
    quality = '1080',
    mode = 'video', // 'video' or 'audio'
    onProgress = () => {},
    onStatus = () => {},
    onError = () => {},
    onComplete = () => {},
  } = options;

  if (!fs.existsSync(DOWNLOADS_DIR)) {
    fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });
  }

  const validation = validateVideoUrl(url);
  if (!validation.valid) {
    const err = new Error(validation.error || 'URL no válida');
    onError(err);
    return;
  }

  if (!ytdlp) {
    const err = new Error('yt-dlp no está disponible');
    onError(err);
    return;
  }

  const index = getNextIndex(DOWNLOADS_DIR);
  onStatus(`Obteniendo información del video en ${validation.platform}...`);

  // First fetch metadata
  ytdlp(url, {
    dumpSingleJson: true,
    noWarnings: true,
    noCheckCertificates: true,
    preferFreeFormats: true,
  }).then(info => {
    const rawTitle = info.title || `video_${Date.now()}`;
    const cleanTitle = rawTitle.replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 80);
    const outTemplate = path.join(DOWNLOADS_DIR, `${index}_${cleanTitle}.%(ext)s`);

    onStatus(`Iniciando descarga: "${rawTitle}"...`);
    onProgress({
      percent: 0,
      title: rawTitle,
      uploader: info.uploader || 'Desconocido',
      duration: info.duration || 0,
      thumbnail: info.thumbnail || null,
      platform: validation.platform,
    });

    const filesBefore = new Set(fs.readdirSync(DOWNLOADS_DIR));

    // Configure format based on mode and quality
    let formatOption = `bestvideo[height<=${quality}]+bestaudio/best[height<=${quality}]/best`;
    const ytdlpArgs = {
      output: outTemplate,
      noPlaylist: true,
      noWarnings: true,
      noCheckCertificates: true,
      newline: true, // Output progress on new lines for easy parsing
    };

    if (mode === 'audio') {
      ytdlpArgs.extractAudio = true;
      ytdlpArgs.audioFormat = 'mp3';
      ytdlpArgs.audioQuality = '0'; // best
    } else {
      ytdlpArgs.format = formatOption;
    }

    const subprocess = ytdlp.exec(url, ytdlpArgs);

    let lastPercent = 0;

    subprocess.stdout.on('data', chunk => {
      const text = chunk.toString();
      const lines = text.split('\n');

      for (const line of lines) {
        // Match yt-dlp progress: [download]  45.2% of ~ 12.50MiB at  3.20MiB/s ETA 00:03
        const match = line.match(/\[download\]\s+([\d\.]+)%\s+of\s+(?:~?\s*)?([^\s]+)\s+at\s+([^\s]+)\s+ETA\s+([^\s]+)/i);
        if (match) {
          const percent = parseFloat(match[1]);
          lastPercent = percent;
          onProgress({
            percent,
            totalSize: match[2],
            speed: match[3],
            eta: match[4],
            text: line.trim(),
          });
          continue;
        }

        // Simpler percentage match: [download] 100% of ...
        const simpleMatch = line.match(/\[download\]\s+([\d\.]+)%/i);
        if (simpleMatch) {
          const percent = parseFloat(simpleMatch[1]);
          if (percent !== lastPercent) {
            lastPercent = percent;
            onProgress({ percent, text: line.trim() });
          }
          continue;
        }

        if (line.includes('[Merger]') || line.includes('Merging formats')) {
          onStatus('Uniendo audio y video en alta calidad...');
        } else if (line.includes('[ExtractAudio]')) {
          onStatus('Convirtiendo a MP3...');
        }
      }
    });

    subprocess.stderr.on('data', chunk => {
      const errText = chunk.toString();
      // Most yt-dlp warnings go to stderr, only treat critical failures as errors
      if (errText.includes('ERROR:')) {
        console.error('[yt-dlp stderr]', errText.trim());
      }
    });

    subprocess.on('close', code => {
      if (code !== 0) {
        onError(new Error(`La descarga finalizó con código ${code}`));
        return;
      }

      // Identify newly created file
      const filesAfter = fs.readdirSync(DOWNLOADS_DIR);
      const matched = filesAfter.find(f => !filesBefore.has(f)) ||
                      filesAfter.find(f => f.startsWith(`${index}_`));

      if (!matched) {
        onError(new Error('El archivo se descargó pero no se pudo localizar'));
        return;
      }

      const finalPath = path.join(DOWNLOADS_DIR, matched);
      const stats = fs.statSync(finalPath);
      const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);

      onComplete({
        index,
        title: rawTitle,
        filename: matched,
        path: finalPath,
        size: stats.size,
        sizeMb: `${sizeMb} MB`,
        duration: info.duration,
        platform: validation.platform,
        thumbnail: info.thumbnail,
      });
    });

    subprocess.on('error', err => {
      onError(err);
    });

  }).catch(err => {
    onError(err);
  });
}

function getDownloadedFiles() {
  if (!fs.existsSync(DOWNLOADS_DIR)) {
    return [];
  }

  const files = fs.readdirSync(DOWNLOADS_DIR);
  const videoFiles = [];

  for (const filename of files) {
    // Exclude hidden/temp files (.part, .ytdl, etc.)
    if (filename.startsWith('.') || filename.endsWith('.part') || filename.endsWith('.ytdl')) {
      continue;
    }

    const fullPath = path.join(DOWNLOADS_DIR, filename);
    try {
      const stats = fs.statSync(fullPath);
      if (stats.isFile()) {
        const ext = path.extname(filename).toLowerCase().replace('.', '');
        const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);
        
        videoFiles.push({
          filename,
          path: fullPath,
          size: stats.size,
          sizeMb: `${sizeMb} MB`,
          mtime: stats.mtime,
          ext,
        });
      }
    } catch {
      // Ignore unreadable files
    }
  }

  // Sort newest first
  return videoFiles.sort((a, b) => new Date(b.mtime) - new Date(a.mtime));
}

module.exports = {
  DOWNLOADS_DIR,
  downloadWithProgress,
  getDownloadedFiles,
  getNextIndex,
};
