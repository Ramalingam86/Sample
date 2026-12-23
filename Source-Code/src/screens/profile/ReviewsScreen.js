import React from 'react';
import { View, Text, ScrollView, SafeAreaView, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useReviews } from '../../context/ReviewsContext';
import { formatDisplayDate } from '../../utils/dateUtils';
import RatingStars from '../../components/RatingStars';
import EmptyState from '../../components/EmptyState';

export default function ReviewsScreen({ navigation, route }) {
  const { colors, spacing, borderRadius, fontSizes } = useTheme();
  const { user } = useAuth();
  const { getAverageRating, getReviewsForUser, reviews } = useReviews();
  const targetUserId = route?.params?.userId || user?.id;
  const received = getReviewsForUser(targetUserId);
  const written = reviews.filter((r) => r.reviewerId === user?.id);
  const rating = getAverageRating(targetUserId);
  const targetName = received[0]?.revieweeName || (targetUserId === user?.id ? user?.name : 'Neighbour');

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: borderRadius.lg }]}>
          <Text style={[styles.name, { color: colors.text, fontSize: fontSizes.xl }]}>{targetName}</Text>
          <View style={styles.ratingRow}>
            <Text style={[styles.average, { color: colors.primaryGreen, fontSize: fontSizes.xxl }]}>
              {rating.count ? rating.average.toFixed(1) : '—'}
            </Text>
            <View>
              <RatingStars value={rating.average} size={20} />
              <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
                {rating.count} review{rating.count === 1 ? '' : 's'}
              </Text>
            </View>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSizes.lg }]}>
          Feedback received ({received.length})
        </Text>
        {received.length ? received.map((review) => (
          <View key={review.id} style={[styles.reviewCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: borderRadius.md }]}>
            <View style={styles.reviewTop}>
              <View>
                <Text style={[styles.reviewer, { color: colors.text, fontSize: fontSizes.md }]}>{review.reviewerName}</Text>
                <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.xs }]}>{formatDisplayDate(review.createdAt)}</Text>
              </View>
              <RatingStars value={review.rating} size={15} />
            </View>
            <Text style={[styles.tool, { color: colors.primaryGreen, fontSize: fontSizes.xs }]}>{review.toolName}</Text>
            {review.comment ? (
              <Text style={[styles.comment, { color: colors.text, fontSize: fontSizes.sm }]}>“{review.comment}”</Text>
            ) : null}
          </View>
        )) : (
          <EmptyState emoji="⭐" title="No reviews yet" message="Reviews appear after completed bookings." />
        )}

        <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSizes.lg, marginTop: spacing.lg }]}>
          Reviews you wrote ({written.length})
        </Text>
        {written.length ? written.map((review) => (
          <View key={review.id} style={[styles.reviewCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: borderRadius.md }]}>
            <View style={styles.reviewTop}>
              <View>
                <Text style={[styles.reviewer, { color: colors.text, fontSize: fontSizes.md }]}>About {review.revieweeName}</Text>
                <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.xs }]}>{formatDisplayDate(review.createdAt)}</Text>
              </View>
              <RatingStars value={review.rating} size={15} />
            </View>
            {review.comment ? (
              <Text style={[styles.comment, { color: colors.text, fontSize: fontSizes.sm }]}>“{review.comment}”</Text>
            ) : null}
          </View>
        )) : (
          <EmptyState emoji="✍️" title="No written reviews yet" message="Rate your neighbours after completed bookings." />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  summaryCard: { borderWidth: 1, padding: 18, marginBottom: 20 },
  name: { fontWeight: '800', marginBottom: 10 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  average: { fontWeight: '800' },
  muted: {},
  sectionTitle: { fontWeight: '800', marginBottom: 12 },
  reviewCard: { borderWidth: 1, padding: 14, marginBottom: 10 },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  reviewer: { fontWeight: '700' },
  tool: { fontWeight: '600', marginTop: 8 },
  comment: { marginTop: 6, lineHeight: 20 },
});
