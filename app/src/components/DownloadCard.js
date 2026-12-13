/**
 * DownloadCard Component
 * Shows a download item in the history list.
 * 
 * Performance:
 *   - Wrapped in React.memo with custom comparator to skip re-renders
 *     when item data hasn't actually changed
 *   - Pre-format date strings only when item changes (not on every render)
 *   - Stable hitSlop object reference (defined outside render)
 */

import React, { memo, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import PlatformBadge from './PlatformBadge';
import { formatFileSize } from '../services/downloadService';

// Stable reference — avoids creating new object each render
const DELETE_HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };

function DownloadCard({ item, onDelete }) {
  // Memoize date formatting — only recalculates when timestamp changes
  const { dateStr, timeStr } = useMemo(() => {
    const date = new Date(item.timestamp);
    return {
      dateStr: date.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      timeStr: date.toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  }, [item.timestamp]);

  // Memoize formatted size
  const sizeStr = useMemo(
    () => (item.size ? formatFileSize(item.size) : null),
    [item.size]
  );

  const isError = item.status === 'failed';

  return (
    <View style={[styles.card, isError && styles.cardError]}>
      <View style={styles.header}>
        <PlatformBadge platform={item.platform} size="small" />
        <Text style={styles.status}>
          {isError ? '❌ Error' : '✅ Descargado'}
        </Text>
      </View>

      <Text style={styles.filename} numberOfLines={2}>
        {item.filename || 'video.mp4'}
      </Text>

      <View style={styles.footer}>
        <Text style={styles.meta}>
          {dateStr} · {timeStr}
        </Text>
        {sizeStr ? (
          <Text style={styles.meta}>{sizeStr}</Text>
        ) : null}
      </View>

      {isError && item.error ? (
        <Text style={styles.errorText} numberOfLines={2}>
          {item.error}
        </Text>
      ) : null}

      {onDelete ? (
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => onDelete(item.id)}
          hitSlop={DELETE_HIT_SLOP}
        >
          <Text style={styles.deleteText}>🗑</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1A1A2E',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2A2A3E',
  },
  cardError: {
    borderColor: '#FF4444',
    backgroundColor: '#1A0F0F',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  status: {
    color: '#888',
    fontSize: 12,
  },
  filename: {
    color: '#E0E0E0',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meta: {
    color: '#666',
    fontSize: 12,
  },
  errorText: {
    color: '#FF6666',
    fontSize: 12,
    marginTop: 6,
  },
  deleteBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  deleteText: {
    fontSize: 16,
  },
});

// Custom comparator: only re-render if the item data actually changed
export default memo(DownloadCard, (prevProps, nextProps) => {
  return (
    prevProps.item.id === nextProps.item.id &&
    prevProps.item.status === nextProps.item.status &&
    prevProps.item.filename === nextProps.item.filename &&
    prevProps.onDelete === nextProps.onDelete
  );
});
