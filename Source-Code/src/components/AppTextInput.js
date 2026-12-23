import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export default function AppTextInput({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  autoCorrect = false,
  multiline = false,
  numberOfLines = 1,
  editable = true,
  leftIcon,
  maxLength,
  style,
  inputStyle,
  ...rest
}) {
  const { colors, spacing, borderRadius, fontSizes } = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const isSecure = secureTextEntry;
  const hasError = Boolean(error);

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={[styles.label, { color: colors.text, fontSize: fontSizes.sm }]}>{label}</Text> : null}
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.inputBackground,
            borderColor: hasError ? colors.dangerRed : colors.border,
            borderRadius: borderRadius.md,
            paddingHorizontal: spacing.md,
          },
          multiline && { minHeight: 100, alignItems: 'flex-start', paddingVertical: spacing.md },
        ]}
      >
        {leftIcon ? (
          <Ionicons name={leftIcon} size={18} color={hasError ? colors.dangerRed : colors.mutedText} style={styles.leftIcon} />
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedText}
          secureTextEntry={isSecure && !showPassword}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          multiline={multiline}
          numberOfLines={numberOfLines}
          textAlignVertical={multiline ? 'top' : 'center'}
          editable={editable}
          maxLength={maxLength}
          style={[
            styles.input,
            { color: colors.text, fontSize: fontSizes.md },
            inputStyle,
          ]}
          {...rest}
        />
        {isSecure ? (
          <TouchableOpacity
            onPress={() => setShowPassword((prev) => !prev)}
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.mutedText}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      {hasError ? (
        <Text style={[styles.error, { color: colors.dangerRed, fontSize: fontSizes.xs }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14 },
  label: { fontWeight: '600', marginBottom: 6 },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 48,
  },
  leftIcon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 10 },
  error: { marginTop: 5, fontWeight: '500' },
});
