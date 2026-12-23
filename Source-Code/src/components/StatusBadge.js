import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { BOOKING_STATUSES } from '../utils/bookingUtils';

const STATUS_COLORS = {
  pending: 'warningOrange',
  approved: 'primaryGreen',
  active: 'primaryGreen',
  returnSubmitted: 'warningOrange',
  completed: 'successGreen',
  cancelled: 'dangerRed',
  rejected: 'dangerRed',
};

export default function StatusBadge({ status, label, dueLabel }) {
  const { colors, borderRadius, fontSizes } = useTheme();
  const key = STATUS_COLORS[status] ? status : 'pending';
  const color = colors[key];
  const text = label || BOOKING_STATUSES[status] || status;

  return (
    <View style={[styles.badge, { backgroundColor: `${color}1A`, borderRadius: borderRadius.pill }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color, fontSize: fontSizes.xs }]}>{text}{dueLabel ? ` · ${dueLabel}` : ''}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  text: { fontWeight: '700' },
});
