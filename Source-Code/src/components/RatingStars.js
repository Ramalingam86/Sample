import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export default function RatingStars({ value = 0, onChange, size = 20, showValue = false }) {
  const { colors, fontSizes } = useTheme();
  const interactive = typeof onChange === 'function';

  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        const icon = (
          <Ionicons
            name={filled ? 'star' : 'star-outline'}
            size={size}
            color={filled ? colors.warningOrange : colors.border}
          />
        );
        return interactive ? (
          <TouchableOpacity
            key={star}
            onPress={() => onChange(star)}
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
            accessibilityLabel={`${star} star${star > 1 ? 's' : ''}`}
          >
            {icon}
          </TouchableOpacity>
        ) : (
          <View key={star} style={styles.staticStar}>{icon}</View>
        );
      })}
      {showValue ? (
        <Text style={[styles.value, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
          {Number(value || 0).toFixed(1)}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  staticStar: {},
  value: { marginLeft: 8, fontWeight: '600' },
});
