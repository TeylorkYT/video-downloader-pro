/**
 * PlatformBadge Component
 * Displays a badge with the platform icon, name, and color.
 * 
 * Performance:
 *   - Wrapped in React.memo to avoid re-renders when props haven't changed
 *   - This is critical because it's rendered inside every DownloadCard in the FlatList
 */

import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getPlatformInfo } from '../utils/platformDetector';

function PlatformBadge({ platform, size = 'medium' }) {
  const info = getPlatformInfo(platform);
  if (!info) return null;

  const isSmall = size === 'small';

  return (
    <View style={[
      styles.badge,
      { backgroundColor: info.bgColor, borderColor: info.color },
      isSmall && styles.badgeSmall,
    ]}>
      <Text style={[styles.icon, isSmall && styles.iconSmall]}>
        {info.icon}
      </Text>
      <Text style={[
        styles.name,
        { color: info.color },
        isSmall && styles.nameSmall,
      ]}>
        {info.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  icon: {
    fontSize: 16,
    marginRight: 6,
  },
  iconSmall: {
    fontSize: 12,
    marginRight: 4,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
  },
  nameSmall: {
    fontSize: 11,
  },
});

export default memo(PlatformBadge);
