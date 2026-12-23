import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTools } from '../../context/ToolsContext';
import { useBookings } from '../../context/BookingsContext';
import { useReviews } from '../../context/ReviewsContext';
import { useTheme } from '../../context/ThemeContext';
import { ToolImage } from '../../components/ToolCard';
import AppButton from '../../components/AppButton';
import AppTextInput from '../../components/AppTextInput';
import DateField from '../../components/DateField';
import RatingStars from '../../components/RatingStars';
import EmptyState from '../../components/EmptyState';
import { addDays, formatDisplayDate, toISODate } from '../../utils/dateUtils';
import { calculateRental } from '../../utils/bookingUtils';
import { confirmAction, showError, showSuccess } from '../../utils/feedback';

export default function ToolDetailsScreen({ navigation, route }) {
  const { colors, spacing, borderRadius, fontSizes } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const { user } = useAuth();
  const { getToolById, updateTool, deleteTool } = useTools();
  const { requestBooking } = useBookings();
  const { getAverageRating } = useReviews();

  const tool = getToolById(route.params.toolId);
  const [showForm, setShowForm] = useState(false);
  const [startDate, setStartDate] = useState(toISODate(addDays(new Date(), 1)));
  const [endDate, setEndDate] = useState(toISODate(addDays(new Date(), 1)));
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isOwner = Boolean(tool && tool.ownerId === user?.id);
  const ownerRating = tool ? getAverageRating(tool.ownerId) : { average: 0, count: 0 };
  const pricing = useMemo(() => {
    if (!tool) return null;
    return calculateRental(startDate, endDate, tool);
  }, [tool, startDate, endDate]);

  if (!tool) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <EmptyState emoji="🧰" title="Tool not found" message="This listing may have been removed." />
      </SafeAreaView>
    );
  }

  const gallery = tool.photos?.length ? tool.photos : [tool.image];
  const invalidRange = new Date(endDate) < new Date(startDate);

  function handleStartDate(value) {
    setStartDate(value);
    if (value && new Date(endDate) < new Date(value)) setEndDate(value);
  }

  function handleRequest() {
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (!datePattern.test(startDate) || !datePattern.test(endDate) || Number.isNaN(new Date(startDate).getTime()) || Number.isNaN(new Date(endDate).getTime())) {
      showError('Invalid dates', 'Use the date picker or YYYY-MM-DD format for both dates.');
      return;
    }
    if (invalidRange) {
      showError('Invalid dates', 'End date must be the same as or after the start date.');
      return;
    }
    setSubmitting(true);
    try {
      const result = requestBooking({ tool, startDate, endDate, message });
      if (!result.ok) {
        showError('Request not sent', result.error);
        return;
      }
      showSuccess('Request sent!', `Your request for ${tool.name} is waiting for ${tool.ownerName} to approve.`, [
        { text: 'View bookings', onPress: () => navigation.navigate('My Bookings') },
        { text: 'OK' },
      ]);
    } finally {
      setSubmitting(false);
    }
  }

  function handleToggleAvailability() {
    const nextAvailable = tool.available === false;
    const result = updateTool(tool.id, { available: nextAvailable });
    if (!result.ok) showError('Could not update', result.error);
    else showSuccess('Availability updated', `${tool.name} is now marked ${nextAvailable ? 'available' : 'unavailable'}.`);
  }

  function handleDelete() {
    confirmAction({
      title: 'Delete listing?',
      message: `Remove ${tool.name} from ToolShare?`,
      confirmLabel: 'Delete',
      onConfirm: () => {
        const result = deleteTool(tool.id);
        if (result.ok) {
          showSuccess('Listing deleted', `${tool.name} was removed from ToolShare.`, () => navigation.goBack());
        } else {
          showError('Could not delete', result.error);
        }
      },
    });
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Photo / emoji hero */}
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={styles.gallery}>
          {gallery.map((img, index) =>
            typeof img === 'string' && (img.startsWith('file:') || img.startsWith('http') || img.startsWith('data:')) ? (
              <Image key={`${img}_${index}`} source={{ uri: img }} style={[styles.heroImage, { width: windowWidth }]} resizeMode="cover" />
            ) : (
              <View key={`${img}_${index}`} style={[styles.heroEmojiWrap, { width: windowWidth, backgroundColor: colors.secondaryGreen }]}>
                <ToolImage image={img} style={styles.heroEmoji} emojiSize={92} />
              </View>
            ),
          )}
        </ScrollView>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, { backgroundColor: colors.secondaryGreen }]}>
              <Text style={[styles.badgeText, { color: colors.primaryGreen, fontSize: fontSizes.xs }]}>{tool.category}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: tool.available !== false ? colors.softGreen : '#FEF3E8' }]}>
              <Text style={[styles.badgeText, { color: tool.available !== false ? colors.successGreen : colors.warningOrange, fontSize: fontSizes.xs }]}>
                {tool.available !== false ? 'Available' : 'Unavailable'}
              </Text>
            </View>
          </View>

          <Text style={[styles.name, { color: colors.text, fontSize: fontSizes.xxl }]}>{tool.name}</Text>
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={15} color={colors.mutedText} />
            <Text style={[styles.meta, { color: colors.mutedText, fontSize: fontSizes.sm }]}>{tool.location}</Text>
            <Text style={[styles.dot, { color: colors.mutedText }]}> • </Text>
            <Ionicons name="sparkles-outline" size={15} color={colors.mutedText} />
            <Text style={[styles.meta, { color: colors.mutedText, fontSize: fontSizes.sm }]}>Condition: {tool.condition}</Text>
          </View>

          <Text style={[styles.sectionLabel, { color: colors.text, fontSize: fontSizes.md }]}>Description</Text>
          <Text style={[styles.description, { color: colors.mutedText, fontSize: fontSizes.md }]}>{tool.description}</Text>

          {tool.availableDates?.length ? (
            <>
              <Text style={[styles.sectionLabel, { color: colors.text, fontSize: fontSizes.md }]}>Owner's available dates</Text>
              <View style={styles.dateChips}>
                {tool.availableDates.map((d) => (
                  <View key={d} style={[styles.dateChip, { backgroundColor: colors.secondaryGreen }]}>
                    <Text style={[styles.dateChipText, { color: colors.primaryGreen, fontSize: fontSizes.xs }]}>{formatDisplayDate(d)}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </View>

        {/* Pricing & deposit */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.text, fontSize: fontSizes.md }]}>Rental & deposit</Text>
          <View style={styles.priceGrid}>
            <View style={[styles.priceBox, { backgroundColor: colors.softGreen }]}>
              <Text style={[styles.caption, { color: colors.mutedText, fontSize: fontSizes.xs }]}>Daily</Text>
              <Text style={[styles.price, { color: colors.primaryGreen, fontSize: fontSizes.xl }]}>${tool.dailyPrice}</Text>
            </View>
            <View style={[styles.priceBox, { backgroundColor: colors.softGreen }]}>
              <Text style={[styles.caption, { color: colors.mutedText, fontSize: fontSizes.xs }]}>Weekend</Text>
              <Text style={[styles.price, { color: colors.primaryGreen, fontSize: fontSizes.xl }]}>${tool.weekendPrice}</Text>
            </View>
            <View style={[styles.priceBox, { backgroundColor: colors.softGreen }]}>
              <Text style={[styles.caption, { color: colors.mutedText, fontSize: fontSizes.xs }]}>Deposit</Text>
              <Text style={[styles.price, { color: colors.primaryGreen, fontSize: fontSizes.xl }]}>${tool.deposit}</Text>
            </View>
          </View>
          <View style={styles.depositNote}>
            <Ionicons name="shield-checkmark-outline" size={16} color={colors.successGreen} />
            <Text style={[styles.depositText, { color: colors.successGreen, fontSize: fontSizes.sm }]}>
              Deposit is fully refundable when the tool is returned in its original condition.
            </Text>
          </View>
        </View>

        {/* Owner card */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.text, fontSize: fontSizes.md }]}>Listed by</Text>
          <View style={styles.ownerRow}>
            <View style={[styles.avatar, { backgroundColor: colors.secondaryGreen }]}>
              <Text style={styles.avatarText}>{(tool.ownerName || 'N').charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.ownerName, { color: colors.text, fontSize: fontSizes.lg }]}>{tool.ownerName}</Text>
              <RatingStars value={ownerRating.average} size={14} showValue />
              <Text style={[styles.meta, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
                {ownerRating.count} review{ownerRating.count === 1 ? '' : 's'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Reviews', { userId: tool.ownerId })}>
              <Text style={[styles.link, { color: colors.primaryGreen, fontSize: fontSizes.sm }]}>Reviews</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Owner management */}
        {isOwner ? (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionLabel, { color: colors.text, fontSize: fontSizes.md }]}>Manage your listing</Text>
            <View style={styles.ownerActions}>
              <AppButton title={tool.available !== false ? 'Mark Unavailable' : 'Mark Available'} variant="secondary" onPress={handleToggleAvailability} />
              <AppButton title="Edit Tool" variant="outline" onPress={() => navigation.navigate('EditTool', { toolId: tool.id })} />
            </View>
            <View style={{ height: spacing.sm }} />
            <AppButton title="Delete Listing" variant="danger" onPress={handleDelete} />
          </View>
        ) : null}

        {/* Booking form */}
        {!isOwner && tool.available !== false ? (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {!showForm ? (
              <AppButton title="Request to Borrow" icon="🛠️" onPress={() => setShowForm(true)} />
            ) : (
              <>
                <Text style={[styles.sectionLabel, { color: colors.text, fontSize: fontSizes.lg }]}>Request to borrow</Text>
                <DateField label="Start date" value={startDate} onChange={handleStartDate} minimumDate={new Date()} />
                <DateField label="End date (due date)" value={endDate} onChange={setEndDate} minimumDate={startDate ? new Date(startDate) : new Date()} error={invalidRange ? 'End date cannot be before start date' : null} />
                <AppTextInput
                  label="Message to owner (optional)"
                  value={message}
                  onChangeText={setMessage}
                  placeholder="Say hello and when you'd like to pick it up"
                  multiline
                  numberOfLines={3}
                  autoCapitalize="sentences"
                />

                <View style={[styles.summary, { backgroundColor: colors.softGreen, borderRadius: borderRadius.md }]}>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: colors.mutedText, fontSize: fontSizes.sm }]}>Duration</Text>
                    <Text style={[styles.summaryValue, { color: colors.text, fontSize: fontSizes.sm }]}>
                      {pricing.days} day{pricing.days > 1 ? 's' : ''}{pricing.isWeekend ? ' (weekend rate)' : ''}
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: colors.mutedText, fontSize: fontSizes.sm }]}>Rental charge</Text>
                    <Text style={[styles.summaryValue, { color: colors.text, fontSize: fontSizes.sm }]}>${pricing.rentalCost}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: colors.mutedText, fontSize: fontSizes.sm }]}>Refundable deposit</Text>
                    <Text style={[styles.summaryValue, { color: colors.text, fontSize: fontSizes.sm }]}>${pricing.deposit}</Text>
                  </View>
                  <View style={[styles.summaryRow, { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 8, paddingTop: 8 }]}>
                    <Text style={[styles.summaryLabel, { color: colors.text, fontSize: fontSizes.md, fontWeight: '700' }]}>Total</Text>
                    <Text style={[styles.summaryValue, { color: colors.primaryGreen, fontSize: fontSizes.lg, fontWeight: '800' }]}>${pricing.total}</Text>
                  </View>
                </View>

                <View style={{ height: spacing.md }} />
                <AppButton title="Send Borrow Request" onPress={handleRequest} disabled={invalidRange} loading={submitting} />
                <View style={{ height: spacing.sm }} />
                <AppButton title="Cancel" variant="ghost" onPress={() => setShowForm(false)} />
              </>
            )}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: 40 },
  gallery: { height: 240 },
  heroImage: { height: 240 },
  heroEmojiWrap: { height: 240, alignItems: 'center', justifyContent: 'center' },
  heroEmoji: { width: 140, height: 140 },
  card: { borderWidth: 1, borderRadius: 16, padding: 18, marginHorizontal: 20, marginTop: 14 },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  badgeText: { fontWeight: '700' },
  name: { fontWeight: '800', marginBottom: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginBottom: 14 },
  meta: {},
  dot: {},
  sectionLabel: { fontWeight: '700', marginBottom: 10 },
  description: { lineHeight: 22, marginBottom: 14 },
  dateChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dateChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  dateChipText: { fontWeight: '600' },
  priceGrid: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  priceBox: { flex: 1, padding: 12, borderRadius: 12, alignItems: 'center' },
  caption: {},
  price: { fontWeight: '800', marginTop: 2 },
  depositNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  depositText: { flex: 1, lineHeight: 19 },
  ownerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 20, fontWeight: '800', color: '#1B7F4B' },
  ownerName: { fontWeight: '700' },
  link: { fontWeight: '700' },
  ownerActions: { flexDirection: 'row', gap: 10 },
  summary: { padding: 14 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  summaryLabel: {},
  summaryValue: { fontWeight: '600' },
});
