/**
 * HomeScreen — Main screen of the app.
 * 
 * Performance optimizations:
 *   - Debounced platform detection (300ms) — avoids running 9 regex arrays on every keystroke
 *   - Throttled download progress updates (only updates state every 2%) — avoids
 *     flooding the render queue with 100s of state updates per second during download
 *   - useRef for non-reactive values (debounce timer, last progress)
 *   - Memoized quality selector buttons with useCallback per-button
 *   - Single batch state reset via handleClear
 */

import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Keyboard,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { StatusBar } from 'expo-status-bar';

import { validateVideoUrl, detectPlatform } from '../utils/urlValidator';
import PlatformBadge from '../components/PlatformBadge';
import { extractVideoUrl } from '../services/videoService';
import { downloadVideo } from '../services/downloadService';
import { addToHistory, getSettings } from '../services/storageService';

const QUALITY_OPTIONS = ['360', '480', '720', '1080'];

export default function HomeScreen() {
  const [url, setUrl] = useState('');
  const [platform, setPlatform] = useState(null);
  const [quality, setQuality] = useState('1080');
  const [status, setStatus] = useState('idle'); // idle | extracting | downloading | done | error
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [settings, setSettings] = useState(null);

  // Refs for non-reactive values (no re-render needed)
  const debounceTimerRef = useRef(null);
  const lastProgressRef = useRef(0);

  // Load settings on mount
  useEffect(() => {
    getSettings().then(s => {
      setSettings(s);
      if (s.defaultQuality) setQuality(s.defaultQuality);
    });
  }, []);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  // Debounced platform detection — avoids running 9 regex arrays on every single keystroke.
  // Waits 300ms after the user stops typing before checking.
  const handleUrlChange = useCallback((text) => {
    setUrl(text);
    setMessage('');
    setStatus('idle');
    setProgress(0);
    lastProgressRef.current = 0;

    // Clear previous debounce
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    if (text.trim().length > 10) {
      debounceTimerRef.current = setTimeout(() => {
        const detected = detectPlatform(text.trim());
        setPlatform(detected);
      }, 300);
    } else {
      setPlatform(null);
    }
  }, []);

  // Paste from clipboard
  const handlePaste = useCallback(async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text && text.trim().length > 0) {
        const trimmed = text.trim();
        setUrl(trimmed);
        setMessage('');
        setStatus('idle');
        setProgress(0);
        lastProgressRef.current = 0;
        // Detect platform immediately for pasted URLs (no debounce needed)
        const detected = detectPlatform(trimmed);
        setPlatform(detected);
      } else {
        setMessage('El portapapeles está vacío');
      }
    } catch (error) {
      setMessage('No se pudo acceder al portapapeles');
    }
  }, []);

  // Throttled progress callback — only updates React state every 2%
  // This prevents flooding the render queue during fast downloads.
  // Without throttling, expo-file-system can fire hundreds of progress
  // events per second, each causing a state update + re-render.
  const handleProgress = useCallback((p) => {
    const rounded = Math.round(p);
    if (rounded - lastProgressRef.current >= 2 || rounded === 100) {
      lastProgressRef.current = rounded;
      setProgress(rounded);
    }
  }, []);

  // Main download flow
  const handleDownload = useCallback(async () => {
    Keyboard.dismiss();

    // Step 1: Validate URL
    const validation = validateVideoUrl(url);
    if (!validation.valid) {
      setStatus('error');
      setMessage(validation.error);
      return;
    }

    setPlatform(validation.platform);

    // Step 2: Extract download URL (calls Cobalt API directly from the phone)
    setStatus('extracting');
    setMessage('Extrayendo enlace de descarga...');
    setProgress(0);
    lastProgressRef.current = 0;

    const extraction = await extractVideoUrl(url, {
      cobaltInstance: settings?.cobaltInstance,
      quality,
    });

    if (!extraction.success) {
      setStatus('error');
      setMessage(extraction.error);
      return;
    }

    // Step 3: Download file
    setStatus('downloading');
    setMessage('Descargando video...');

    try {
      const result = await downloadVideo(
        extraction.downloadUrl,
        extraction.filename,
        handleProgress
      );

      // Step 4: Save to history
      await addToHistory({
        url: url.trim(),
        platform: validation.platform,
        filename: result.filename,
        size: result.size,
        status: 'completed',
      });

      setStatus('done');
      setProgress(100);
      setMessage(`✅ ¡Video guardado en tu galería!`);

    } catch (downloadError) {
      setStatus('error');
      setMessage(downloadError.message || 'Error al descargar el video');

      // Save error to history
      await addToHistory({
        url: url.trim(),
        platform: validation.platform,
        filename: extraction.filename,
        status: 'failed',
        error: downloadError.message,
      });
    }
  }, [url, quality, settings, handleProgress]);

  // Reset state
  const handleClear = useCallback(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    setUrl('');
    setPlatform(null);
    setStatus('idle');
    setProgress(0);
    setMessage('');
    lastProgressRef.current = 0;
  }, []);

  const isProcessing = status === 'extracting' || status === 'downloading';
  const showProgress = status === 'downloading' || status === 'done';

  // Memoized quality button handler factory
  const qualityHandlers = useMemo(() => {
    const handlers = {};
    QUALITY_OPTIONS.forEach(q => {
      handlers[q] = () => setQuality(q);
    });
    return handlers;
  }, []);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>📥 Video Downloader</Text>
        <Text style={styles.subtitle}>
          Pega el enlace de un video para descargarlo
        </Text>
      </View>

      {/* URL Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="https://www.youtube.com/watch?v=..."
          placeholderTextColor="#555"
          value={url}
          onChangeText={handleUrlChange}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          editable={!isProcessing}
          selectTextOnFocus
        />

        <View style={styles.inputActions}>
          <TouchableOpacity
            style={styles.pasteBtn}
            onPress={handlePaste}
            disabled={isProcessing}
          >
            <Text style={styles.pasteBtnText}>📋 Pegar</Text>
          </TouchableOpacity>

          {url.length > 0 && (
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={handleClear}
              disabled={isProcessing}
            >
              <Text style={styles.clearBtnText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Platform Badge */}
      {platform && (
        <View style={styles.platformRow}>
          <PlatformBadge platform={platform} />
        </View>
      )}

      {/* Quality Selector */}
      <View style={styles.qualitySection}>
        <Text style={styles.qualityLabel}>Calidad:</Text>
        <View style={styles.qualityOptions}>
          {QUALITY_OPTIONS.map((q) => (
            <TouchableOpacity
              key={q}
              style={[
                styles.qualityBtn,
                quality === q && styles.qualityBtnActive,
              ]}
              onPress={qualityHandlers[q]}
              disabled={isProcessing}
            >
              <Text
                style={[
                  styles.qualityText,
                  quality === q && styles.qualityTextActive,
                ]}
              >
                {q}p
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Download Button */}
      <TouchableOpacity
        style={[
          styles.downloadBtn,
          isProcessing && styles.downloadBtnDisabled,
          status === 'done' && styles.downloadBtnDone,
        ]}
        onPress={handleDownload}
        disabled={isProcessing || url.trim().length === 0}
      >
        {isProcessing ? (
          <View style={styles.downloadBtnContent}>
            <ActivityIndicator color="#FFF" size="small" />
            <Text style={styles.downloadBtnText}>
              {status === 'extracting' ? 'Extrayendo...' : 'Descargando...'}
            </Text>
          </View>
        ) : (
          <Text style={styles.downloadBtnText}>
            {status === 'done' ? '✅ Descargado' : '⬇️ Descargar Video'}
          </Text>
        )}
      </TouchableOpacity>

      {/* Progress Bar */}
      {showProgress && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${progress}%` },
                status === 'done' && styles.progressFillDone,
              ]}
            />
          </View>
          <Text style={styles.progressText}>{progress}%</Text>
        </View>
      )}

      {/* Status Message */}
      {message ? (
        <View style={[
          styles.messageBox,
          status === 'error' && styles.messageError,
          status === 'done' && styles.messageDone,
        ]}>
          <Text style={[
            styles.messageText,
            status === 'error' && styles.messageTextError,
            status === 'done' && styles.messageTextDone,
          ]}>
            {message}
          </Text>
        </View>
      ) : null}

      {/* Supported Platforms */}
      <View style={styles.supportedSection}>
        <Text style={styles.supportedTitle}>Plataformas soportadas:</Text>
        <Text style={styles.supportedList}>
          YouTube · Facebook · TikTok · Instagram · Twitter/X · Reddit · Vimeo · Pinterest · Dailymotion
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F1A',
  },
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 28,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: '#888',
  },

  // Input
  inputContainer: {
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#1A1A2E',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A2A3E',
    padding: 16,
    fontSize: 15,
    color: '#E0E0E0',
    minHeight: 56,
  },
  inputActions: {
    flexDirection: 'row',
    marginTop: 10,
    gap: 10,
  },
  pasteBtn: {
    backgroundColor: '#1A1A2E',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#3A3A5E',
  },
  pasteBtnText: {
    color: '#A0A0FF',
    fontSize: 14,
    fontWeight: '600',
  },
  clearBtn: {
    backgroundColor: '#2A1A1A',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#4A2A2A',
  },
  clearBtnText: {
    color: '#FF6666',
    fontSize: 16,
    fontWeight: '600',
  },

  // Platform
  platformRow: {
    marginBottom: 16,
  },

  // Quality
  qualitySection: {
    marginBottom: 20,
  },
  qualityLabel: {
    color: '#888',
    fontSize: 14,
    marginBottom: 8,
  },
  qualityOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  qualityBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#1A1A2E',
    borderWidth: 1,
    borderColor: '#2A2A3E',
  },
  qualityBtnActive: {
    backgroundColor: '#2020FF20',
    borderColor: '#6060FF',
  },
  qualityText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '600',
  },
  qualityTextActive: {
    color: '#8080FF',
  },

  // Download button
  downloadBtn: {
    backgroundColor: '#4040FF',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  downloadBtnDisabled: {
    backgroundColor: '#2A2A4E',
  },
  downloadBtnDone: {
    backgroundColor: '#1A4A1A',
  },
  downloadBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  downloadBtnText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '700',
  },

  // Progress
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#1A1A2E',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4040FF',
    borderRadius: 4,
  },
  progressFillDone: {
    backgroundColor: '#40CC40',
  },
  progressText: {
    color: '#888',
    fontSize: 13,
    fontWeight: '600',
    minWidth: 40,
    textAlign: 'right',
  },

  // Message
  messageBox: {
    backgroundColor: '#1A1A2E',
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2A2A3E',
  },
  messageError: {
    backgroundColor: '#1A0F0F',
    borderColor: '#FF4444',
  },
  messageDone: {
    backgroundColor: '#0F1A0F',
    borderColor: '#40CC40',
  },
  messageText: {
    color: '#AAA',
    fontSize: 14,
  },
  messageTextError: {
    color: '#FF6666',
  },
  messageTextDone: {
    color: '#60DD60',
  },

  // Supported platforms
  supportedSection: {
    marginTop: 8,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#1A1A2E',
  },
  supportedTitle: {
    color: '#555',
    fontSize: 12,
    marginBottom: 6,
  },
  supportedList: {
    color: '#444',
    fontSize: 12,
    lineHeight: 18,
  },
});
