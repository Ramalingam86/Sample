import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export function ToolImage({ image, style, emojiSize = 40 }) {
  const { colors, borderRadius } = useTheme();
  const isUri = typeof image === 'string' && (image.startsWith('http') || image.startsWith('file:') || image.startsWith('data:'));

  if (isUri) {
    return <Image source={{ uri: image }} style={style} resizeMode="cover" />;
  }
  return (
    <View style={[style, styles.emojiHolder, { backgroundColor: colors.secondaryGreen, borderRadius: borderRadius.sm }]}>
      <Text style={[styles.emoji, { fontSize: emojiSize }]}>{image || '🧰'}</Text>
    </View>
  );
}

export default function ToolCard({ tool, onPress, compact = false }) {
  const { colors, spacing, borderRadius, fontSizes, shadows } = useTheme();
  const available = tool.available !== false;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.88}
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderRadius: borderRadius.lg,
          padding: compact ? spacing.md : spacing.lg,
          marginBottom: spacing.md,
        },
        shadows.card,
      ]}
    >
      <View style={[styles.row, compact && styles.rowCompact]}>
        <ToolImage image={tool.image} style={[styles.image, compact && styles.imageCompact]} emojiSize={compact ? 30 : 40} />
        <View style={styles.info}>
          <View style={styles.titleRow}>
            <Text numberOfLines={2} style={[styles.name, { color: colors.text, fontSize: compact ? fontSizes.md : fontSizes.lg }]}>
              {tool.name}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: colors.secondaryGreen, borderRadius: borderRadius.pill }]}>
            <Text style={[styles.badgeText, { color: colors.primaryGreen, fontSize: fontSizes.xs }]}>
              {tool.category}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="person-outline" size={13} color={colors.mutedText} />
            <Text numberOfLines={1} style={[styles.meta, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
              {tool.ownerName}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={13} color={colors.mutedText} />
            <Text numberOfLines={1} style={[styles.meta, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
              {tool.location}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.statusPill,
            {
              backgroundColor: available ? colors.softGreen : '#FEF3E8',
              borderRadius: borderRadius.pill,
            },
          ]}
        >
          <Text style={[styles.statusText, { color: available ? colors.successGreen : colors.warningOrange, fontSize: fontSizes.xs }]}>
            {available ? 'Available' : 'Unavailable'}
          </Text>
        </View>
      </View>

      <View style={[styles.footer, { borderTopColor: colors.border, marginTop: spacing.md, paddingTop: spacing.md }]}>
        <View>
          <Text style={[styles.caption, { color: colors.mutedText, fontSize: fontSizes.xs }]}>Daily rental</Text>
          <Text style={[styles.price, { color: colors.text, fontSize: fontSizes.lg }]}>
            ${Number(tool.dailyPrice || 0).toFixed(0)}<Text style={[styles.perDay, { color: colors.mutedText, fontSize: fontSizes.xs }]}>/day</Text>
          </Text>
        </View>
        <View style={styles.depositBox}>
          <Ionicons name="shield-checkmark-outline" size={14} color={colors.primaryGreen} />
          <Text style={[styles.depositText, { color: colors.primaryGreen, fontSize: fontSizes.sm }]}>
            ${Number(tool.deposit || 0).toFixed(0)} refundable deposit
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {},
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  rowCompact: { alignItems: 'center' },
  image: { width: 78, height: 78, marginRight: 12 },
  imageCompact: { width: 60, height: 60 },
  emojiHolder: { alignItems: 'center', justifyContent: 'center' },
  emoji: {},
  info: { flex: 1, paddingRight: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  name: { fontWeight: '700', marginBottom: 5 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 3, marginBottom: 6 },
  badgeText: { fontWeight: '600' },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  meta: { marginLeft: 4 },
  statusPill: { paddingHorizontal: 9, paddingVertical: 4 },
  statusText: { fontWeight: '700' },
  footer: { borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  caption: {},
  price: { fontWeight: '800' },
  perDay: { fontWeight: '500' },
  depositBox: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  depositText: { fontWeight: '600' },
});
