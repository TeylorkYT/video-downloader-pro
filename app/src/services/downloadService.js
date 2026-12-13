/**
 * Download Service
 * Handles file downloads using expo-file-system with progress tracking.
 * Saves files to the device gallery via expo-media-library.
 */

import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';

/**
 * Downloads a video file to the device.
 * @param {string} downloadUrl - Direct URL to download from.
 * @param {string} filename - Desired filename.
 * @param {function} onProgress - Progress callback (0-100).
 * @returns {Promise<object>} Download result with local file URI.
 */
export async function downloadVideo(downloadUrl, filename, onProgress) {
  if (!downloadUrl) {
    throw new Error('URL de descarga no proporcionada');
  }

  // Sanitize filename
  const safeName = sanitizeFilename(filename || 'video.mp4');
  const localUri = `${FileSystem.documentDirectory}${safeName}`;

  try {
    // Request media library permissions
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Se necesitan permisos para guardar el video en tu galería');
    }

    // Create the download resumable for progress tracking
    const downloadResumable = FileSystem.createDownloadResumable(
      downloadUrl,
      localUri,
      {},
      (downloadProgress) => {
        if (onProgress && downloadProgress.totalBytesExpectedToWrite > 0) {
          const progress = Math.round(
            (downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite) * 100
          );
          onProgress(progress);
        }
      }
    );

    // Start the download
    const result = await downloadResumable.downloadAsync();

    if (!result || !result.uri) {
      throw new Error('La descarga no produjo un archivo válido');
    }

    // Verify file exists and has content
    const fileInfo = await FileSystem.getInfoAsync(result.uri);
    if (!fileInfo.exists || fileInfo.size === 0) {
      throw new Error('El archivo descargado está vacío o corrupto');
    }

    // Save to device gallery
    const asset = await MediaLibrary.createAssetAsync(result.uri);

    // Try to create/find a "VideoDownloader" album
    let album = await MediaLibrary.getAlbumAsync('VideoDownloader');
    if (!album) {
      await MediaLibrary.createAlbumAsync('VideoDownloader', asset, false);
    } else {
      await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
    }

    // Clean up the temp file from document directory
    try {
      await FileSystem.deleteAsync(result.uri, { idempotent: true });
    } catch {
      // Non-critical: temp file cleanup failed
    }

    return {
      success: true,
      localUri: asset.uri,
      filename: safeName,
      size: fileInfo.size,
      savedToGallery: true,
    };
  } catch (error) {
    // Clean up partial download on error
    try {
      await FileSystem.deleteAsync(localUri, { idempotent: true });
    } catch {
      // Ignore cleanup errors
    }

    throw error;
  }
}

/**
 * Sanitizes a filename to be safe for the filesystem.
 * @param {string} filename - Original filename.
 * @returns {string} Sanitized filename.
 */
export function sanitizeFilename(filename) {
  if (!filename) return 'video.mp4';

  // Remove path separators and dangerous characters
  let safe = filename
    .replace(/[\/\\:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^\.+/, '')
    .trim();

  // Ensure it has a video extension
  const videoExtensions = ['.mp4', '.mkv', '.webm', '.avi', '.mov', '.flv'];
  const hasVideoExt = videoExtensions.some(ext => safe.toLowerCase().endsWith(ext));
  if (!hasVideoExt) {
    safe += '.mp4';
  }

  // Limit length
  if (safe.length > 200) {
    const ext = safe.slice(safe.lastIndexOf('.'));
    safe = safe.slice(0, 200 - ext.length) + ext;
  }

  return safe || 'video.mp4';
}

/**
 * Formats file size to human readable string.
 * @param {number} bytes - File size in bytes.
 * @returns {string} Formatted size.
 */
export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let unitIndex = 0;
  let size = bytes;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  return `${size.toFixed(unitIndex > 0 ? 1 : 0)} ${units[unitIndex]}`;
}
