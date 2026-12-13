/**
 * Cobalt API Service
 * Primary engine for extracting video download URLs.
 * 
 * Cobalt is an open-source media downloader that supports 15+ platforms.
 * This service connects to a Cobalt API instance and returns direct download URLs.
 * 
 * API Docs: https://github.com/imputnet/cobalt/blob/main/docs/api.md
 */

const DEFAULT_COBALT_URL = 'https://api.cobalt.tools';

/**
 * Extracts a download URL using the Cobalt API.
 * @param {string} videoUrl - The source video URL to extract.
 * @param {object} options - Extraction options.
 * @param {string} [options.cobaltBaseUrl] - Custom Cobalt instance URL.
 * @param {string} [options.videoQuality='1080'] - Video quality (144-4320 or 'max').
 * @param {string} [options.audioFormat='mp3'] - Audio format.
 * @param {string} [options.downloadMode='auto'] - 'auto', 'audio', or 'mute'.
 * @param {number} [options.timeoutMs=30000] - Request timeout in milliseconds.
 * @returns {Promise<object>} Result with download URL and metadata.
 */
async function extractWithCobalt(videoUrl, options = {}) {
  const {
    cobaltBaseUrl = DEFAULT_COBALT_URL,
    videoQuality = '1080',
    audioFormat = 'mp3',
    downloadMode = 'auto',
    timeoutMs = 30000,
  } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const requestBody = {
      url: videoUrl,
      videoQuality,
      audioFormat,
      downloadMode,
      filenameStyle: 'pretty',
    };

    const response = await fetch(`${cobaltBaseUrl}/`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Cobalt API error (${response.status}): ${errorText}`);
    }

    const data = await response.json();

    // Cobalt returns different response types
    // "tunnel" or "redirect" = success with a download URL
    // "picker" = multiple options to choose from
    // "error" = something went wrong
    if (data.status === 'error') {
      throw new Error(`Cobalt error: ${data.error?.code || 'unknown'}`);
    }

    if (data.status === 'picker' && data.picker && data.picker.length > 0) {
      // Multiple options — return the first video option
      const videoOption = data.picker.find(p => p.type === 'video') || data.picker[0];
      return {
        success: true,
        source: 'cobalt',
        downloadUrl: videoOption.url,
        filename: data.filename || null,
        picker: data.picker,
      };
    }

    if (data.status === 'tunnel' || data.status === 'redirect') {
      return {
        success: true,
        source: 'cobalt',
        downloadUrl: data.url,
        filename: data.filename || null,
      };
    }

    // Fallback: if there's a URL in the response, use it
    if (data.url) {
      return {
        success: true,
        source: 'cobalt',
        downloadUrl: data.url,
        filename: data.filename || null,
      };
    }

    throw new Error(`Cobalt: respuesta inesperada — ${JSON.stringify(data)}`);
  } catch (error) {
    clearTimeout(timeoutId);

    if (error.name === 'AbortError') {
      throw new Error('Cobalt: timeout — la solicitud tardó demasiado');
    }

    throw error;
  }
}

module.exports = {
  extractWithCobalt,
  DEFAULT_COBALT_URL,
};
