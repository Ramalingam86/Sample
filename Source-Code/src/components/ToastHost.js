import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { subscribeToasts } from '../utils/feedback';

const TOAST_DURATION = 2200;

export default function ToastHost() {
  const { colors, borderRadius, fontSizes, shadows } = useTheme();
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const unsubscribe = subscribeToasts((next) => {
      if (timer.current) clearTimeout(timer.current);
      setToast(next);
      fade.setValue(0);
      Animated.timing(fade, {
        toValue: 1,
        duration: 160,
        useNativeDriver: true,
      }).start();
      timer.current = setTimeout(() => {
        Animated.timing(fade, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start(() => setToast(null));
      }, TOAST_DURATION);
    });
    return () => {
      unsubscribe();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [fade]);

  if (!toast) return null;

  const tone = {
    success: colors.successGreen,
    error: colors.dangerRed,
    warning: colors.warningOrange,
    info: colors.primaryGreen,
  }[toast.tone] || colors.primaryGreen;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        { opacity: fade },
      ]}
    >
      <View
        style={[
          styles.toast,
          {
            backgroundColor: colors.card,
            borderColor: tone,
            borderRadius: borderRadius.md,
          },
          shadows.card,
        ]}
      >
        <View style={[styles.accent, { backgroundColor: tone }]} />
        <Text style={styles.icon}>{toast.icon}</Text>
        <View style={styles.copy}>
          <Text style={[styles.title, { color: colors.text, fontSize: fontSizes.sm }]}>{toast.title}</Text>
          {toast.message ? (
            <Text style={[styles.message, { color: colors.mutedText, fontSize: fontSizes.xs }]}>{toast.message}</Text>
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },
  toast: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
    overflow: 'hidden',
  },
  accent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  icon: { fontSize: 18 },
  copy: { flex: 1 },
  title: { fontWeight: '700' },
  message: { marginTop: 2, lineHeight: 16 },
});
