/**
 * yt-dlp Service (Fallback)
 * Uses yt-dlp command-line tool as a fallback when Cobalt API fails.
 * 
 * yt-dlp is the most reliable video extraction tool available,
 * supporting 1000+ sites, but it's slower and heavier than Cobalt.
 * 
 * Requires yt-dlp to be installed on the system:
 *   pip install yt-dlp
 *   OR download from: https://github.com/yt-dlp/yt-dlp/releases
 */

let ytdlp;
try {
  ytdlp = require('yt-dlp-exec');
} catch {
  ytdlp = null;
}

/**
 * Extracts video information and download URL using yt-dlp.
 * @param {string} videoUrl - The source video URL.
 * @param {object} options - Extraction options.
 * @param {string} [options.videoQuality='1080'] - Max video height.
 * @param {number} [options.timeoutMs=60000] - Timeout in milliseconds.
 * @returns {Promise<object>} Result with download URL and metadata.
 */
async function extractWithYtdlp(videoUrl, options = {}) {
  if (!ytdlp) {
    throw new Error('yt-dlp no está instalado. Instálalo con: pip install yt-dlp');
  }

  const { videoQuality = '1080', timeoutMs = 60000 } = options;

  try {
    // Use yt-dlp to get the best video URL in JSON format
    const result = await Promise.race([
      ytdlp(videoUrl, {
        dumpSingleJson: true,
        noWarnings: true,
        noCheckCertificates: true,
        preferFreeFormats: true,
        format: `bestvideo[height<=${videoQuality}]+bestaudio/best[height<=${videoQuality}]/best`,
        noPlaylist: true,
      }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('yt-dlp: timeout')), timeoutMs)
      ),
    ]);

    if (!result) {
      throw new Error('yt-dlp: no se obtuvo información del video');
    }

    // Extract the best download URL
    const downloadUrl = result.url || result.requested_downloads?.[0]?.url;
    if (!downloadUrl) {
      // If no direct URL, try to get from formats
      const formats = result.formats || [];
      const bestFormat = formats
        .filter(f => f.url && f.vcodec !== 'none')
        .sort((a, b) => (b.height || 0) - (a.height || 0))
        .find(f => (f.height || 0) <= parseInt(videoQuality));

      if (!bestFormat) {
        throw new Error('yt-dlp: no se encontró un formato de descarga válido');
      }

      return {
        success: true,
        source: 'yt-dlp',
        downloadUrl: bestFormat.url,
        filename: result.filename || `${result.title || 'video'}.${bestFormat.ext || 'mp4'}`,
        metadata: {
          title: result.title || null,
          duration: result.duration || null,
          thumbnail: result.thumbnail || null,
          uploader: result.uploader || null,
          resolution: bestFormat.height ? `${bestFormat.width}x${bestFormat.height}` : null,
        },
      };
    }

    return {
      success: true,
      source: 'yt-dlp',
      downloadUrl,
      filename: result.filename || `${result.title || 'video'}.${result.ext || 'mp4'}`,
      metadata: {
        title: result.title || null,
        duration: result.duration || null,
        thumbnail: result.thumbnail || null,
        uploader: result.uploader || null,
        resolution: result.resolution || null,
      },
    };
  } catch (error) {
    if (error.message.includes('timeout')) {
      throw new Error('yt-dlp: la extracción tardó demasiado');
    }
    throw new Error(`yt-dlp error: ${error.message}`);
  }
}

/**
 * Checks if yt-dlp is available on the system.
 * @returns {boolean}
 */
function isYtdlpAvailable() {
  return ytdlp !== null;
}

module.exports = {
  extractWithYtdlp,
  isYtdlpAvailable,
};
