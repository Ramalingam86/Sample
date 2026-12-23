import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon,
  style,
  textStyle,
}) {
  const { colors, spacing, borderRadius, fontSizes, shadows } = useTheme();
  const isDisabled = disabled || loading;

  const background = {
    primary: colors.primaryGreen,
    secondary: colors.secondaryGreen,
    outline: colors.card,
    danger: colors.dangerRed,
    ghost: 'transparent',
  }[variant] || colors.primaryGreen;

  const foreground = {
    primary: colors.white,
    secondary: colors.primaryGreen,
    outline: colors.primaryGreen,
    danger: colors.white,
    ghost: colors.primaryGreen,
  }[variant] || colors.white;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.85}
      style={[
        styles.button,
        {
          backgroundColor: isDisabled ? colors.border : background,
          borderRadius: borderRadius.md,
          paddingVertical: spacing.md + 2,
          paddingHorizontal: spacing.lg,
        },
        variant === 'primary' && !isDisabled && shadows.button,
        variant === 'outline' && !isDisabled && { borderWidth: 1, borderColor: colors.primaryGreen },
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={foreground} size="small" />
        ) : (
          <>
            {icon ? <Text style={[styles.icon, { color: foreground }]}>{icon}</Text> : null}
            <Text
              style={[
                styles.text,
                { color: isDisabled ? colors.mutedText : foreground, fontSize: fontSizes.md },
                textStyle,
              ]}
            >
              {title}
            </Text>
          </>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center', minHeight: 50 },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  icon: { marginRight: 8, fontSize: 16 },
  text: { fontWeight: '700', textAlign: 'center' },
});
