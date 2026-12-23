import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { showError, showToast } from '../utils/feedback';

export async function pickImageAsync() {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    showError('Permission needed', 'Please allow gallery access to choose a tool photo.');
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 0.7,
  });
  if (result.canceled || !result.assets?.length) return null;
  return result.assets[0].uri;
}

export default function PhotoPicker({ label = 'Tool photo', photos = [], onPhotosChange, max = 3 }) {
  const { colors, spacing, borderRadius, fontSizes } = useTheme();
  const [picking, setPicking] = useState(false);

  async function handlePick() {
    setPicking(true);
    try {
      const uri = await pickImageAsync();
      if (uri) {
        onPhotosChange([...photos, uri].slice(0, max));
        showToast('success', `${label} added`, 'Photo updated.');
      }
    } catch (error) {
      showError('Could not pick image', 'Please try again or skip adding a photo.');
    } finally {
      setPicking(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text, fontSize: fontSizes.sm }]}>{label}</Text>
      <Text style={[styles.hint, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
        Choose up to {max} photo{max > 1 ? 's' : ''} from your gallery
      </Text>
      <View style={styles.row}>
        {photos.map((uri, index) => (
          <View key={`${uri}_${index}`} style={styles.thumbWrap}>
            <Image source={{ uri }} style={[styles.thumb, { borderRadius: borderRadius.md }]} />
            <TouchableOpacity
              onPress={() => {
                onPhotosChange(photos.filter((_, i) => i !== index));
                showToast('info', 'Photo removed', `${label} updated.`);
              }}
              style={[styles.remove, { backgroundColor: colors.dangerRed, borderRadius: borderRadius.pill }]}
            >
              <Ionicons name="close" size={14} color={colors.white} />
            </TouchableOpacity>
          </View>
        ))}
        {photos.length < max ? (
          <TouchableOpacity
            onPress={handlePick}
            disabled={picking}
            style={[
              styles.addButton,
              {
                borderColor: colors.primaryGreen,
                backgroundColor: colors.secondaryGreen,
                borderRadius: borderRadius.md,
              },
            ]}
          >
            <Ionicons name="camera-outline" size={24} color={colors.primaryGreen} />
            <Text style={[styles.addText, { color: colors.primaryGreen, fontSize: fontSizes.xs }]}>
              {picking ? 'Loading...' : 'Add photo'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 14 },
  label: { fontWeight: '600', marginBottom: 2 },
  hint: { marginBottom: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  thumbWrap: { position: 'relative' },
  thumb: { width: 78, height: 78 },
  remove: { position: 'absolute', top: -6, right: -6, width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  addButton: { width: 78, height: 78, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 3 },
  addText: { fontWeight: '600' },
});
