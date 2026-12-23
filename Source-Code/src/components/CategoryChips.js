import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { showToast } from '../utils/feedback';

export default function CategoryChips({ categories, selected, onSelect, horizontal = true }) {
  const { colors, spacing, borderRadius, fontSizes } = useTheme();
  const all = ['All', ...categories];

  const renderChips = () =>
    all.map((category) => {
      const active = selected === category || (!selected && category === 'All');
      return (
        <TouchableOpacity
          key={category}
          onPress={() => {
            const next = category === 'All' ? null : category;
            onSelect(next);
            showToast('info', next ? `Category: ${next}` : 'All categories', next ? 'Selection updated.' : 'Category filter cleared.');
          }}
          style={[
            styles.chip,
            {
              marginRight: horizontal ? spacing.sm : 0,
              marginBottom: horizontal ? 0 : spacing.sm,
              paddingHorizontal: spacing.md,
              paddingVertical: 8,
              borderRadius: borderRadius.pill,
              backgroundColor: active ? colors.primaryGreen : colors.card,
              borderColor: active ? colors.primaryGreen : colors.border,
            },
          ]}
        >
          <Text style={[styles.chipText, { color: active ? colors.white : colors.mutedText, fontSize: fontSizes.sm }]}>
            {category}
          </Text>
        </TouchableOpacity>
      );
    });

  return (
    <ScrollView
      horizontal={horizontal}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={horizontal ? { paddingRight: spacing.lg } : { flexDirection: 'row', flexWrap: 'wrap' }}
    >
      {renderChips()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chip: { borderWidth: 1, alignSelf: 'flex-start' },
  chipText: { fontWeight: '600' },
});
