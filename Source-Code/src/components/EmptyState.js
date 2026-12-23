import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function EmptyState({ emoji = '🌱', title, message, action }) {
  const { colors, spacing, borderRadius, fontSizes } = useTheme();
  return (
    <View style={[styles.container, { padding: spacing.xxl }]}>
      <View style={[styles.icon, { backgroundColor: colors.secondaryGreen, borderRadius: borderRadius.xl }]}>
        <Text style={styles.emoji}>{emoji}</Text>
      </View>
      <Text style={[styles.title, { color: colors.text, fontSize: fontSizes.lg }]}>{title}</Text>
      {message ? (
        <Text style={[styles.message, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
          {message}
        </Text>
      ) : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
  icon: { width: 78, height: 78, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emoji: { fontSize: 36 },
  title: { fontWeight: '700', textAlign: 'center', marginBottom: 6 },
  message: { textAlign: 'center', lineHeight: 20 },
  action: { marginTop: 18 },
});
