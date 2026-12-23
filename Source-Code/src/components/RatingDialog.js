import React, { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import RatingStars from './RatingStars';
import AppTextInput from './AppTextInput';
import AppButton from './AppButton';
import { showToast } from '../utils/feedback';

export default function RatingDialog({ visible, title, onClose, onSubmit, submitting = false }) {
  const { colors, spacing, borderRadius, fontSizes } = useTheme();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  function handleSubmit() {
    if (rating < 1) return;
    onSubmit(rating, comment);
    setRating(0);
    setComment('');
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.card, { backgroundColor: colors.card, borderRadius: borderRadius.lg }]}>
          <Text style={[styles.title, { color: colors.text, fontSize: fontSizes.lg }]}>{title || 'Rate your experience'}</Text>
          <Text style={[styles.subtitle, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
            Your feedback helps neighbours lend and borrow with confidence.
          </Text>
          <View style={styles.stars}>
            <RatingStars
              value={rating}
              onChange={(value) => {
                setRating(value);
                showToast('info', `${value} star${value === 1 ? '' : 's'} selected`, 'Ready to submit your rating.');
              }}
              size={34}
            />
          </View>
          <AppTextInput
            label="Written feedback (optional)"
            value={comment}
            onChangeText={setComment}
            placeholder="Friendly, on time, tool in great condition..."
            multiline
            numberOfLines={3}
            autoCapitalize="sentences"
          />
          <AppButton title="Submit Rating" onPress={handleSubmit} disabled={rating < 1} loading={submitting} />
          <View style={{ height: spacing.sm }} />
          <AppButton title="Not now" variant="ghost" onPress={() => { setRating(0); setComment(''); onClose(); }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { width: '100%', padding: 22 },
  title: { fontWeight: '800', marginBottom: 6 },
  subtitle: { lineHeight: 20, marginBottom: 18 },
  stars: { alignItems: 'center', marginBottom: 20 },
});
