/**
 * Video Service — Direct Cobalt API (No Backend Required)
 * 
 * The app calls Cobalt API instances directly from the phone.
 * No PC, no backend server, no extra infrastructure needed.
 * 
 * How it works:
 *   1. User pastes a video URL
 *   2. App sends POST request directly to a Cobalt API instance
 *   3. Cobalt returns the direct download URL
 *   4. App downloads the file to the phone gallery
 * 
 * Multiple Cobalt instances are tried in sequence if one fails.
 */

// List of Cobalt API instances to try (in order of priority)
// Users can add their own instance in Settings
const DEFAULT_COBALT_INSTANCES = [
  'https://api.cobalt.tools',
];

/**
 * Extracts a video download URL by calling Cobalt API directly.
 * Tries multiple instances if the first one fails.
 * 
 * @param {string} videoUrl - The video URL to extract.
 * @param {object} options - Options.
 * @param {string} [options.cobaltInstance] - Custom Cobalt instance URL.
 * @param {string} [options.quality='1080'] - Video quality.
 * @param {string} [options.mode='auto'] - Download mode ('auto', 'audio', 'mute').
 * @param {number} [options.timeoutMs=30000] - Request timeout.
 * @returns {Promise<object>} Extraction result.
 */
export async function extractVideoUrl(videoUrl, options = {}) {
  const {
    cobaltInstance = null,
    quality = '1080',
    mode = 'auto',
    timeoutMs = 30000,
  } = options;

  // Build list of instances to try
  const instances = [];
  if (cobaltInstance && cobaltInstance.trim().length > 0) {
    instances.push(cobaltInstance.trim().replace(/\/+$/, ''));
  }
  DEFAULT_COBALT_INSTANCES.forEach(inst => {
    if (!instances.includes(inst)) instances.push(inst);
  });

  const errors = [];

  for (const instance of instances) {
    try {
      const result = await callCobaltApi(instance, videoUrl, {
        quality,
        mode,
        timeoutMs,
      });
      return result;
    } catch (error) {
      errors.push({ instance, error: error.message });
      // Continue to next instance
    }
  }

  // All instances failed
  const lastError = errors[errors.length - 1]?.error || 'Error desconocido';
  return {
    success: false,
    error: `No se pudo extraer el video: ${lastError}`,
    details: errors,
  };
}

/**
 * Calls a single Cobalt API instance.
 * @param {string} baseUrl - Cobalt instance URL.
 * @param {string} videoUrl - Video URL to process.
 * @param {object} options - Quality, mode, timeout.
 * @returns {Promise<object>} Result with downloadUrl.
 */
async function callCobaltApi(baseUrl, videoUrl, options) {
  const { quality, mode, timeoutMs } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: videoUrl,
        videoQuality: quality,
        downloadMode: mode,
        filenameStyle: 'pretty',
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(`Error HTTP ${response.status}: ${text.slice(0, 100)}`);
    }

    const data = await response.json();

    // Handle Cobalt error responses
    if (data.status === 'error') {
      const code = data.error?.code || 'unknown';
      const friendlyError = getCobaltErrorMessage(code);
      throw new Error(friendlyError);
    }

    // Handle picker response (multiple media items, e.g. Instagram carousel)
    if (data.status === 'picker' && data.picker && data.picker.length > 0) {
      const videoOption = data.picker.find(p => p.type === 'video') || data.picker[0];
      return {
        success: true,
        source: 'cobalt',
        downloadUrl: videoOption.url,
        filename: data.filename || 'video.mp4',
      };
    }

    // Handle tunnel/redirect responses (standard single video)
    if (data.status === 'tunnel' || data.status === 'redirect' || data.url) {
      return {
        success: true,
        source: 'cobalt',
        downloadUrl: data.url,
        filename: data.filename || 'video.mp4',
      };
    }

    throw new Error('Respuesta inesperada del servidor');
  } catch (error) {
    clearTimeout(timeoutId);

    if (error.name === 'AbortError') {
      throw new Error('La solicitud tardó demasiado');
    }

    // Network error on mobile
    if (error.message.includes('Network request failed')) {
      throw new Error('Sin conexión a internet');
    }

    throw error;
  }
}

/**
 * Translates Cobalt error codes to user-friendly Spanish messages.
 */
function getCobaltErrorMessage(code) {
  const messages = {
    'error.api.link.invalid': 'El enlace no es válido',
    'error.api.link.unsupported': 'Esta plataforma no es soportada',
    'error.api.fetch.fail': 'No se pudo obtener el video. Puede estar privado o eliminado',
    'error.api.fetch.rate': 'Demasiadas solicitudes. Espera un momento e intenta de nuevo',
    'error.api.content.video.unavailable': 'El video no está disponible',
    'error.api.content.video.live': 'No se pueden descargar transmisiones en vivo',
    'error.api.content.video.age': 'El video tiene restricción de edad',
    'error.api.content.post.unavailable': 'La publicación no está disponible',
    'error.api.youtube.decipher': 'No se pudo procesar el video de YouTube',
    'error.api.youtube.login': 'Este video requiere iniciar sesión en YouTube',
  };
  return messages[code] || `Error al extraer el video (${code})`;
}

/**
 * Tests if a Cobalt instance is reachable.
 * @param {string} instanceUrl - Cobalt instance URL to test.
 * @returns {Promise<object>} Connection test result.
 */
export async function testCobaltInstance(instanceUrl) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(`${instanceUrl}/`, {
      method: 'GET',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    return {
      online: response.ok || response.status === 405,
      status: response.status,
      url: instanceUrl,
    };
  } catch (error) {
    return {
      online: false,
      error: error.name === 'AbortError'
        ? 'No responde (timeout)'
        : 'No se puede conectar',
      url: instanceUrl,
    };
  }
}

export { DEFAULT_COBALT_INSTANCES };
