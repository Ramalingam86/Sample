import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppTextInput from '../../components/AppTextInput';
import AppButton from '../../components/AppButton';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { isFormValid, validateRegister } from '../../utils/validation';

const INITIAL = { name: '', email: '', phone: '', password: '', confirmPassword: '' };

export default function RegisterScreen({ navigation }) {
  const { colors, spacing, fontSizes } = useTheme();
  const { register, error: authError, setError } = useAuth();
  const [form, setForm] = useState(INITIAL);
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const errors = useMemo(() => validateRegister(form), [form]);
  const valid = isFormValid(errors);

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (authError) setError(null);
  };

  async function handleRegister() {
    setTouched({ name: true, email: true, phone: true, password: true, confirmPassword: true });
    if (!valid) return;
    setSubmitting(true);
    try {
      await register(form);
    } finally {
      setSubmitting(false);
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
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
            <Ionicons name="arrow-back" size={22} color={colors.primaryGreen} />
          </TouchableOpacity>

          <Text style={[styles.title, { color: colors.text, fontSize: fontSizes.xxl }]}>Join ToolShare</Text>
          <Text style={[styles.subtitle, { color: colors.mutedText, fontSize: fontSizes.md }]}>
            Create your neighbour profile to start sharing tools.
          </Text>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <AppTextInput
              label="Name"
              value={form.name}
              onChangeText={(v) => update('name', v)}
              placeholder="Your full name"
              leftIcon="person-outline"
              autoCapitalize="words"
              error={touched.name ? errors.name : null}
            />
            <AppTextInput
              label="Email"
              value={form.email}
              onChangeText={(v) => update('email', v)}
              placeholder="you@example.com"
              keyboardType="email-address"
              leftIcon="mail-outline"
              error={touched.email ? errors.email : null}
            />
            <AppTextInput
              label="Phone Number"
              value={form.phone}
              onChangeText={(v) => update('phone', v)}
              placeholder="+1 555 123 4567"
              keyboardType="phone-pad"
              leftIcon="call-outline"
              error={touched.phone ? errors.phone : null}
            />
            <AppTextInput
              label="Password"
              value={form.password}
              onChangeText={(v) => update('password', v)}
              placeholder="At least 6 characters"
              secureTextEntry
              leftIcon="lock-closed-outline"
              error={touched.password ? errors.password : null}
            />
            <AppTextInput
              label="Confirm Password"
              value={form.confirmPassword}
              onChangeText={(v) => update('confirmPassword', v)}
              placeholder="Re-enter your password"
              secureTextEntry
              leftIcon="lock-closed-outline"
              error={touched.confirmPassword ? errors.confirmPassword : null}
            />

            {authError ? (
              <Text style={[styles.authError, { color: colors.dangerRed, fontSize: fontSizes.sm }]}>
                {authError}
              </Text>
            ) : null}

            <View style={{ height: spacing.sm }} />
            <AppButton title="Register" onPress={handleRegister} disabled={!valid} loading={submitting} />
          </View>

          <TouchableOpacity
            onPress={() => { setError(null); navigation.navigate('Login'); }}
            style={styles.linkRow}
          >
            <Text style={[styles.linkText, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
              Already have an account?{' '}
            </Text>
            <Text style={[styles.link, { color: colors.primaryGreen, fontSize: fontSizes.sm }]}>Login</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 30, paddingTop: 16 },
  back: { alignSelf: 'flex-start', paddingVertical: 8, marginBottom: 8 },
  title: { fontWeight: '800', marginBottom: 6 },
  subtitle: { lineHeight: 22, marginBottom: 20 },
  card: { borderWidth: 1, borderRadius: 16, padding: 20 },
  authError: { fontWeight: '600', marginBottom: 10 },
  linkRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  linkText: {},
  link: { fontWeight: '700' },
});
