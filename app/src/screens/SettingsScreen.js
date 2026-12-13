/**
 * SettingsScreen — App configuration.
 * 
 * Settings:
 * - Cobalt API instance URL (the engine that extracts download links)
 * - Default video quality
 * - Test connection to Cobalt instance
 * - Reset settings
 * 
 * No backend server needed — the app calls Cobalt API directly.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { getSettings, saveSettings, resetSettings } from '../services/storageService';
import { testCobaltInstance } from '../services/videoService';

const QUALITY_OPTIONS = ['360', '480', '720', '1080'];

export default function SettingsScreen() {
  const [settings, setLocalSettings] = useState(null);
  const [testStatus, setTestStatus] = useState(null); // null | 'testing' | 'online' | 'offline'
  const [testInfo, setTestInfo] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    getSettings().then(s => setLocalSettings(s));
  }, []);

  const updateSetting = useCallback((key, value) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  }, []);

  const handleSave = useCallback(async () => {
    if (settings) {
      await saveSettings(settings);
      setHasChanges(false);
      Alert.alert('✅', 'Configuración guardada');
    }
  }, [settings]);

  const handleReset = useCallback(() => {
    Alert.alert(
      'Restaurar valores',
      '¿Restaurar la configuración a los valores por defecto?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restaurar',
          onPress: async () => {
            const defaults = await resetSettings();
            setLocalSettings(defaults);
            setHasChanges(false);
          },
        },
      ]
    );
  }, []);

  const handleTestConnection = useCallback(async () => {
    if (!settings?.cobaltInstance) return;

    setTestStatus('testing');
    setTestInfo(null);

    const result = await testCobaltInstance(settings.cobaltInstance);

    if (result.online) {
      setTestStatus('online');
      setTestInfo(result);
    } else {
      setTestStatus('offline');
      setTestInfo(result);
    }
  }, [settings?.cobaltInstance]);

  if (!settings) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color="#6060FF" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>⚙️ Configuración</Text>

      {/* Cobalt Instance */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Instancia de Cobalt</Text>
        <Text style={styles.sectionDesc}>
          Motor que extrae los enlaces de descarga. La app se conecta directamente desde tu celular, sin necesidad de una PC.
        </Text>

        <TextInput
          style={styles.input}
          value={settings.cobaltInstance}
          onChangeText={(text) => updateSetting('cobaltInstance', text)}
          placeholder="https://api.cobalt.tools"
          placeholderTextColor="#555"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />

        <TouchableOpacity
          style={styles.testBtn}
          onPress={handleTestConnection}
          disabled={testStatus === 'testing'}
        >
          {testStatus === 'testing' ? (
            <ActivityIndicator color="#FFF" size="small" />
          ) : (
            <Text style={styles.testBtnText}>🔗 Probar conexión</Text>
          )}
        </TouchableOpacity>

        {testStatus === 'online' && (
          <View style={styles.statusBox}>
            <Text style={styles.statusOnline}>✅ Cobalt conectado</Text>
            <Text style={styles.statusDetail}>
              Instancia funcionando correctamente
            </Text>
          </View>
        )}

        {testStatus === 'offline' && (
          <View style={[styles.statusBox, styles.statusBoxError]}>
            <Text style={styles.statusOffline}>❌ No se puede conectar</Text>
            {testInfo?.error && (
              <Text style={styles.statusDetail}>{testInfo.error}</Text>
            )}
          </View>
        )}
      </View>

      {/* How it works info */}
      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>💡 ¿Cómo funciona?</Text>
        <Text style={styles.infoText}>
          La app envía el enlace del video a una instancia de Cobalt (un servicio gratuito de código abierto) y recibe la URL directa de descarga. Todo sucede desde tu celular, sin necesidad de una computadora.
        </Text>
      </View>

      {/* Default Quality */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Calidad por defecto</Text>
        <View style={styles.qualityOptions}>
          {QUALITY_OPTIONS.map((q) => (
            <TouchableOpacity
              key={q}
              style={[
                styles.qualityBtn,
                settings.defaultQuality === q && styles.qualityBtnActive,
              ]}
              onPress={() => updateSetting('defaultQuality', q)}
            >
              <Text
                style={[
                  styles.qualityText,
                  settings.defaultQuality === q && styles.qualityTextActive,
                ]}
              >
                {q}p
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Save Button */}
      {hasChanges && (
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>💾 Guardar cambios</Text>
        </TouchableOpacity>
      )}

      {/* Reset */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
          <Text style={styles.resetBtnText}>🔄 Restaurar valores por defecto</Text>
        </TouchableOpacity>
      </View>

      {/* App Info */}
      <View style={styles.infoSection}>
        <Text style={styles.appInfoText}>Video Downloader v1.0.0</Text>
        <Text style={styles.appInfoSubtext}>
          100% en tu celular — Sin necesidad de PC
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
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 24,
  },

  // Section
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    color: '#E0E0E0',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  sectionDesc: {
    color: '#666',
    fontSize: 13,
    marginBottom: 12,
    lineHeight: 18,
  },

  // Input
  input: {
    backgroundColor: '#1A1A2E',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2A2A3E',
    padding: 14,
    fontSize: 15,
    color: '#E0E0E0',
  },

  // Test Connection
  testBtn: {
    backgroundColor: '#2A2A4E',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  testBtnText: {
    color: '#A0A0FF',
    fontSize: 14,
    fontWeight: '600',
  },

  // Status
  statusBox: {
    backgroundColor: '#0F1A0F',
    borderRadius: 8,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#2A4A2A',
  },
  statusBoxError: {
    backgroundColor: '#1A0F0F',
    borderColor: '#4A2A2A',
  },
  statusOnline: {
    color: '#60DD60',
    fontSize: 14,
    fontWeight: '600',
  },
  statusOffline: {
    color: '#FF6666',
    fontSize: 14,
    fontWeight: '600',
  },
  statusDetail: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
  },

  // Info box
  infoBox: {
    backgroundColor: '#1A1A2E',
    borderRadius: 10,
    padding: 14,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#2A2A3E',
  },
  infoTitle: {
    color: '#A0A0FF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  infoText: {
    color: '#888',
    fontSize: 13,
    lineHeight: 19,
  },

  // Quality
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

  // Save
  saveBtn: {
    backgroundColor: '#4040FF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 24,
  },
  saveBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },

  // Reset
  resetBtn: {
    backgroundColor: '#1A1A2E',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2A2A3E',
  },
  resetBtnText: {
    color: '#888',
    fontSize: 14,
  },

  // App Info
  infoSection: {
    marginTop: 32,
    alignItems: 'center',
  },
  appInfoText: {
    color: '#444',
    fontSize: 13,
  },
  appInfoSubtext: {
    color: '#333',
    fontSize: 11,
    marginTop: 2,
  },
});
