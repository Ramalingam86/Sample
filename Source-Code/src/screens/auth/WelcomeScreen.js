import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import AppButton from '../../components/AppButton';
import { useTheme } from '../../context/ThemeContext';

export default function WelcomeScreen({ navigation }) {
  const { colors, spacing, borderRadius, fontSizes, shadows } = useTheme();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <View style={styles.hero}>
          <View style={[styles.illustration, { backgroundColor: colors.secondaryGreen, borderRadius: borderRadius.xl }]}>
            <Text style={styles.emoji}>🛠️</Text>
            <View style={[styles.floatBadge, { backgroundColor: colors.card, borderRadius: borderRadius.pill }, shadows.card]}>
              <Text style={styles.floatEmoji}>🪛</Text>
            </View>
          </View>
          <Text style={[styles.title, { color: colors.primaryGreen, fontSize: fontSizes.xxl }]}>ToolShare</Text>
          <Text style={[styles.tagline, { color: colors.text, fontSize: fontSizes.xl }]}>Borrow More, Buy Less</Text>
          <Text style={[styles.description, { color: colors.mutedText, fontSize: fontSizes.md }]}>
            Share drills, ladders and everyday tools with neighbours nearby. Save money, build trust, and get the job done.
          </Text>
        </View>

        <View style={styles.features}>
          {[
            ['💸', 'Low-cost daily & weekend rentals'],
            ['🛡️', 'Refundable deposits & condition photos'],
            ['⏰', 'Friendly return reminders'],
          ].map(([icon, label]) => (
            <View key={label} style={[styles.feature, { backgroundColor: colors.card, borderRadius: borderRadius.md }, shadows.card]}>
              <Text style={styles.featureIcon}>{icon}</Text>
              <Text style={[styles.featureText, { color: colors.text, fontSize: fontSizes.sm }]}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.actions, { paddingBottom: spacing.xl }]}>
          <AppButton title="Login" onPress={() => navigation.navigate('Login')} />
          <View style={{ height: spacing.md }} />
          <AppButton
            title="Register"
            variant="outline"
            onPress={() => navigation.navigate('Register')}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 24, justifyContent: 'space-between', paddingTop: 36 },
  hero: { alignItems: 'center' },
  illustration: { width: 156, height: 156, alignItems: 'center', justifyContent: 'center', marginBottom: 24, position: 'relative' },
  emoji: { fontSize: 78 },
  floatBadge: { position: 'absolute', right: -12, bottom: 8, width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  floatEmoji: { fontSize: 26 },
  title: { fontWeight: '800', marginBottom: 6, letterSpacing: 0.5 },
  tagline: { fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  description: { textAlign: 'center', lineHeight: 22 },
  features: { gap: 10 },
  feature: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16 },
  featureIcon: { fontSize: 20, marginRight: 12 },
  featureText: { fontWeight: '500', flex: 1 },
  actions: {},
});
