import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Platform, StyleSheet } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { formatDisplayDate, startOfDay, toDate, toISODate } from '../utils/dateUtils';
import AppTextInput from './AppTextInput';

export default function DateField({ label, value, onChange, minimumDate, error }) {
  const { colors, spacing, borderRadius, fontSizes } = useTheme();
  const [open, setOpen] = useState(false);

  const handleChange = (event, selectedDate) => {
    if (Platform.OS !== 'ios') setOpen(false);
    if (event.type === 'dismissed' || !selectedDate) return;
    onChange(toISODate(startOfDay(selectedDate)));
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text, fontSize: fontSizes.sm }]}>{label}</Text>
      {Platform.OS === 'web' ? (
        <AppTextInput
          value={value || ''}
          onChangeText={onChange}
          placeholder="YYYY-MM-DD"
          error={error}
          keyboardType="numeric"
          autoCapitalize="none"
        />
      ) : (
        <>
          <TouchableOpacity
            onPress={() => setOpen(true)}
            style={[
              styles.trigger,
              {
                backgroundColor: colors.inputBackground,
                borderColor: error ? colors.dangerRed : colors.border,
                borderRadius: borderRadius.md,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            <Ionicons name="calendar-outline" size={18} color={colors.primaryGreen} />
            <Text style={[styles.value, { color: value ? colors.text : colors.mutedText, fontSize: fontSizes.md }]}>
              {value ? formatDisplayDate(value) : 'Select date'}
            </Text>
          </TouchableOpacity>
          {error ? <Text style={[styles.error, { color: colors.dangerRed, fontSize: fontSizes.xs }]}>{error}</Text> : null}
          {open ? (
            <DateTimePicker
              value={value ? toDate(value) : new Date()}
              mode="date"
              display="default"
              minimumDate={minimumDate ? startOfDay(minimumDate) : undefined}
              onChange={handleChange}
            />
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 14 },
  label: { fontWeight: '600', marginBottom: 6 },
  trigger: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, minHeight: 48, gap: 10 },
  value: { fontWeight: '500' },
  error: { marginTop: 5 },
});
