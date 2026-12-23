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
import { isFormValid, validateLogin } from '../../utils/validation';

export default function LoginScreen({ navigation }) {
  const { colors, spacing, fontSizes } = useTheme();
  const { login, error: authError, setError } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const errors = useMemo(() => validateLogin(form), [form]);
  const valid = isFormValid(errors);

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (authError) setError(null);
  };

  async function handleLogin() {
    console.log('[ToolShare] Login values:', { email: form.email.trim(), passwordLength: form.password.length });
    setTouched({ email: true, password: true });
    if (!valid) return;
    setSubmitting(true);
    try {
      await login(form);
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

          <Text style={[styles.emoji, { fontSize: 48 }]}>👋</Text>
          <Text style={[styles.title, { color: colors.text, fontSize: fontSizes.xxl }]}>Welcome back</Text>
          <Text style={[styles.subtitle, { color: colors.mutedText, fontSize: fontSizes.md }]}>
            Sign in to borrow and share tools in your neighbourhood.
          </Text>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <AppTextInput
              label="Email"
              value={form.email}
              onChangeText={(v) => update('email', v)}
              placeholder="you@example.com"
              keyboardType="email-address"
              leftIcon="mail-outline"
              autoCapitalize="none"
              error={touched.email ? errors.email : null}
            />
            <AppTextInput
              label="Password"
              value={form.password}
              onChangeText={(v) => update('password', v)}
              placeholder="Enter your password"
              secureTextEntry
              leftIcon="lock-closed-outline"
              error={touched.password ? errors.password : null}
            />

            {authError ? (
              <Text style={[styles.authError, { color: colors.dangerRed, fontSize: fontSizes.sm }]}>
                {authError}
              </Text>
            ) : null}

            <View style={{ height: spacing.sm }} />
            <AppButton title="Login" onPress={handleLogin} disabled={!valid} loading={submitting} />
          </View>

          <TouchableOpacity
            onPress={() => { setError(null); navigation.navigate('Register'); }}
            style={styles.linkRow}
          >
            <Text style={[styles.linkText, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
              New here?{' '}
            </Text>
            <Text style={[styles.link, { color: colors.primaryGreen, fontSize: fontSizes.sm }]}>Register</Text>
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
  emoji: { marginBottom: 8 },
  title: { fontWeight: '800', marginBottom: 6 },
  subtitle: { lineHeight: 22, marginBottom: 24 },
  card: { borderWidth: 1, borderRadius: 16, padding: 20 },
  authError: { fontWeight: '600', marginBottom: 10 },
  linkRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  linkText: {},
  link: { fontWeight: '700' },
});
