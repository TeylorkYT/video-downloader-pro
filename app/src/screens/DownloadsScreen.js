/**
 * DownloadsScreen — Download history screen.
 * 
 * Shows all past downloads with status, platform, filename, date, and size.
 * Allows deleting individual items and clearing all history.
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import DownloadCard from '../components/DownloadCard';
import { getDownloadHistory, removeFromHistory, clearHistory } from '../services/storageService';

export default function DownloadsScreen() {
  const [history, setHistory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Reload history when screen comes into focus
  const loadHistory = useCallback(async () => {
    const data = await getDownloadHistory();
    setHistory(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadHistory();
    setRefreshing(false);
  }, [loadHistory]);

  const handleDelete = useCallback(async (id) => {
    await removeFromHistory(id);
    setHistory(prev => prev.filter(item => item.id !== id));
  }, []);

  const handleClearAll = useCallback(() => {
    if (history.length === 0) return;

    Alert.alert(
      'Borrar historial',
      '¿Estás seguro de que quieres borrar todo el historial de descargas?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar todo',
          style: 'destructive',
          onPress: async () => {
            await clearHistory();
            setHistory([]);
          },
        },
      ]
    );
  }, [history.length]);

  const renderItem = useCallback(({ item }) => (
    <DownloadCard item={item} onDelete={handleDelete} />
  ), [handleDelete]);

  const keyExtractor = useCallback((item) => item.id, []);

  // Memoize counters — only recalculate when history array reference changes
  const { completedCount, failedCount } = useMemo(() => {
    let completed = 0;
    let failed = 0;
    for (let i = 0; i < history.length; i++) {
      if (history[i].status === 'completed') completed++;
      else if (history[i].status === 'failed') failed++;
    }
    return { completedCount: completed, failedCount: failed };
  }, [history]);

  return (
    <View style={styles.container}>
      {/* Header with stats */}
      <View style={styles.header}>
        <Text style={styles.title}>📂 Descargas</Text>
        <View style={styles.stats}>
          <Text style={styles.statText}>
            ✅ {completedCount} · ❌ {failedCount}
          </Text>
          {history.length > 0 && (
            <TouchableOpacity onPress={handleClearAll}>
              <Text style={styles.clearText}>Borrar todo</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {history.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📭</Text>
          <Text style={styles.emptyText}>No hay descargas aún</Text>
          <Text style={styles.emptySubtext}>
            Tus descargas aparecerán aquí
          </Text>
        </View>
      ) : (
        <FlatList
          data={history}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#6060FF"
              colors={['#6060FF']}
            />
          }
          // Performance optimizations
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          windowSize={10}
          initialNumToRender={10}
          getItemLayout={(data, index) => ({
            length: 120,
            offset: 120 * index,
            index,
          })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F1A',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statText: {
    color: '#888',
    fontSize: 14,
  },
  clearText: {
    color: '#FF5555',
    fontSize: 13,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 80,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    color: '#666',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
  },
  emptySubtext: {
    color: '#444',
    fontSize: 14,
  },
});
