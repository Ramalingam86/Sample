import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { isValidPhone } from '../../utils/validation';
import AppTextInput from '../../components/AppTextInput';
import AppButton from '../../components/AppButton';
import PhotoPicker from '../../components/PhotoPicker';
import { showError, showSuccess } from '../../utils/feedback';

export default function EditProfileScreen({ navigation }) {
  const { colors, spacing, fontSizes } = useTheme();
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    location: user?.location || '',
  });
  const [photo, setPhoto] = useState(user?.photo ? [user.photo] : []);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!form.name.trim()) {
      setError('Name is required');
      showError('Check your profile', 'Name is required.');
      return;
    }
    if (!isValidPhone(form.phone)) {
      setError('Enter a valid phone number');
      showError('Check your profile', 'Enter a valid phone number.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const result = await updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        location: form.location.trim() || 'Maple Street',
        photo: photo[0] || null,
      });
      if (!result.ok) showError('Could not save profile', result.error || 'Please try again.');
      else {
        showSuccess('Profile updated', 'Your neighbour profile has been saved.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: colors.text, fontSize: fontSizes.xl }]}>Edit profile</Text>
          <Text style={[styles.subtitle, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
            Keep your neighbour details up to date.
          </Text>

          <PhotoPicker label="Profile photo" photos={photo} onPhotosChange={setPhoto} max={1} />

          <AppTextInput
            label="Name"
            value={form.name}
            onChangeText={(v) => setForm((p) => ({ ...p, name: v }))}
            autoCapitalize="words"
            error={error && !form.name.trim() ? error : null}
          />
          <AppTextInput
            label="Email"
            value={user?.email || ''}
            editable={false}
            leftIcon="mail-outline"
          />
          <AppTextInput
            label="Phone Number"
            value={form.phone}
            onChangeText={(v) => setForm((p) => ({ ...p, phone: v }))}
            keyboardType="phone-pad"
            leftIcon="call-outline"
            error={error && error.includes('phone') ? error : null}
          />
          <AppTextInput
            label="Location / Street"
            value={form.location}
            onChangeText={(v) => setForm((p) => ({ ...p, location: v }))}
            autoCapitalize="words"
            leftIcon="location-outline"
          />

          {error ? <Text style={[styles.error, { color: colors.dangerRed, fontSize: fontSizes.sm }]}>{error}</Text> : null}

          <View style={{ height: spacing.md }} />
          <AppButton title="Save Profile" onPress={handleSave} loading={saving} />
          <View style={{ height: spacing.sm }} />
          <AppButton title="Cancel" variant="outline" onPress={() => navigation.goBack()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  title: { fontWeight: '800' },
  subtitle: { marginTop: 4, marginBottom: 18 },
  error: { marginBottom: 10, fontWeight: '600' },
});
