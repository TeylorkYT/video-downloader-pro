/**
 * App.js — Root component with bottom tab navigation.
 * 
 * Performance optimizations:
 *   - React.lazy + Suspense for Downloads and Settings screens
 *     (only loaded when the user navigates to them for the first time)
 *   - TabIcon wrapped in React.memo to prevent re-renders on navigation
 *   - Static screen options objects (not recreated on each render)
 *   - Stable tabBarStyle object reference
 */

import React, { memo, Suspense, lazy } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View, ActivityIndicator, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import HomeScreen from './src/screens/HomeScreen';

// Lazy-load secondary screens — they don't need to be in memory
// until the user actually navigates to them
const DownloadsScreen = lazy(() => import('./src/screens/DownloadsScreen'));
const SettingsScreen = lazy(() => import('./src/screens/SettingsScreen'));

const Tab = createBottomTabNavigator();

// Dark theme for navigation — defined once outside component, never recreated
const DarkTheme = Object.freeze({
  dark: true,
  colors: Object.freeze({
    primary: '#6060FF',
    background: '#0F0F1A',
    card: '#141428',
    text: '#E0E0E0',
    border: '#1A1A2E',
    notification: '#FF4444',
  }),
  fonts: Object.freeze({
    regular: { fontFamily: 'System', fontWeight: '400' },
    medium: { fontFamily: 'System', fontWeight: '500' },
    bold: { fontFamily: 'System', fontWeight: '700' },
    heavy: { fontFamily: 'System', fontWeight: '800' },
  }),
});

// TabIcon memoized — avoids re-renders when switching tabs
const TabIcon = memo(function TabIcon({ emoji, focused }) {
  return (
    <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.5 }}>
      {emoji}
    </Text>
  );
});

// Loading fallback for lazy screens
function ScreenLoader() {
  return (
    <View style={loaderStyles.container}>
      <ActivityIndicator color="#6060FF" size="large" />
    </View>
  );
}

const loaderStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

// Wrap lazy screens in Suspense
function LazyDownloadsScreen(props) {
  return (
    <Suspense fallback={<ScreenLoader />}>
      <DownloadsScreen {...props} />
    </Suspense>
  );
}

function LazySettingsScreen(props) {
  return (
    <Suspense fallback={<ScreenLoader />}>
      <SettingsScreen {...props} />
    </Suspense>
  );
}

// Static screen options — defined once, stable references
const tabBarStyle = Object.freeze({
  backgroundColor: '#141428',
  borderTopColor: '#1A1A2E',
  borderTopWidth: 1,
  height: 60,
  paddingBottom: 8,
  paddingTop: 6,
});

const tabBarLabelStyle = Object.freeze({
  fontSize: 11,
  fontWeight: '600',
});

const screenOptions = Object.freeze({
  headerShown: false,
  tabBarStyle,
  tabBarActiveTintColor: '#8080FF',
  tabBarInactiveTintColor: '#555',
  tabBarLabelStyle,
});

const homeOptions = {
  tabBarLabel: 'Descargar',
  tabBarIcon: ({ focused }) => <TabIcon emoji="⬇️" focused={focused} />,
};

const downloadsOptions = {
  tabBarLabel: 'Descargas',
  tabBarIcon: ({ focused }) => <TabIcon emoji="📂" focused={focused} />,
};

const settingsOptions = {
  tabBarLabel: 'Ajustes',
  tabBarIcon: ({ focused }) => <TabIcon emoji="⚙️" focused={focused} />,
};

export default function App() {
  return (
    <>
      <StatusBar style="light" />
      <NavigationContainer theme={DarkTheme}>
        <Tab.Navigator screenOptions={screenOptions}>
          <Tab.Screen
            name="Home"
            component={HomeScreen}
            options={homeOptions}
          />
          <Tab.Screen
            name="Downloads"
            component={LazyDownloadsScreen}
            options={downloadsOptions}
          />
          <Tab.Screen
            name="Settings"
            component={LazySettingsScreen}
            options={settingsOptions}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </>
  );
}
