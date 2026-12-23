import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useBookings } from '../../context/BookingsContext';
import { useReviews } from '../../context/ReviewsContext';
import { useTheme } from '../../context/ThemeContext';
import { ToolImage } from '../../components/ToolCard';
import StatusBadge from '../../components/StatusBadge';
import AppButton from '../../components/AppButton';
import EmptyState from '../../components/EmptyState';
import RatingDialog from '../../components/RatingDialog';
import { daysLeft, formatDueLabel, formatShortDate, isDueToday, isOverdue } from '../../utils/dateUtils';
import { confirmAction, showError, showSuccess } from '../../utils/feedback';

const SECTIONS = [
  { key: 'pending', title: 'Pending' },
  { key: 'approved', title: 'Approved' },
  { key: 'active', title: 'Active' },
  { key: 'completed', title: 'Completed' },
  { key: 'cancelled', title: 'Cancelled' },
];

export default function BookingsScreen({ navigation }) {
  const { colors, spacing, borderRadius, fontSizes, shadows } = useTheme();
  const { user } = useAuth();
  const { myBookings, loading, approveBooking, rejectBooking, cancelBooking } = useBookings();
  const { addReview, hasReviewed } = useReviews();
  const [ratingTarget, setRatingTarget] = useState(null);
  const [ratingSubmitting, setRatingSubmitting] = useState(false);

  const grouped = useMemo(() => {
    const groups = { pending: [], approved: [], active: [], completed: [], cancelled: [] };
    for (const b of myBookings) {
      if (['active', 'returnSubmitted'].includes(b.status)) groups.active.push(b);
      else if (['cancelled', 'rejected'].includes(b.status)) groups.cancelled.push(b);
      else if (groups[b.status]) groups[b.status].push(b);
    }
    return groups;
  }, [myBookings]);

  const dueSummary = useMemo(() => {
    const relevant = myBookings.filter((b) => ['approved', 'active', 'returnSubmitted'].includes(b.status));
    return {
      overdue: relevant.filter((b) => isOverdue(b.dueDate, new Date(), b.status)),
      dueToday: relevant.filter((b) => isDueToday(b.dueDate)),
      upcoming: relevant.filter((b) => {
        const left = daysLeft(b.dueDate);
        return left > 0 && left <= 3;
      }),
    };
  }, [myBookings]);

  function handleApprove(booking) {
    const result = approveBooking(booking.id);
    if (!result.ok) showError('Cannot approve', result.error);
    else showSuccess('Request approved', `The borrower can now complete the simulated deposit payment for ${booking.toolName}.`);
  }

  function handleReject(booking) {
    confirmAction({
      title: 'Reject request?',
      message: `Decline ${booking.borrowerName}'s request for ${booking.toolName}?`,
      onConfirm: () => {
        const result = rejectBooking(booking.id);
        if (!result.ok) showError('Could not reject', result.error);
        else showSuccess('Request rejected', `${booking.borrowerName}'s request for ${booking.toolName} was declined.`);
      },
    });
  }

  function handleCancel(booking) {
    confirmAction({
      title: 'Cancel booking?',
      message: `Cancel the booking for ${booking.toolName}?`,
      onConfirm: () => {
        const result = cancelBooking(booking.id);
        if (!result.ok) showError('Could not cancel', result.error);
        else showSuccess('Booking cancelled', `The booking for ${booking.toolName} has been cancelled.`);
      },
    });
  }

  async function handleRatingSubmit(rating, comment) {
    if (!ratingTarget) return;
    setRatingSubmitting(true);
    try {
      const result = addReview({
        bookingId: ratingTarget.booking.id,
        revieweeId: ratingTarget.revieweeId,
        rating,
        comment,
      });
      if (!result.ok) showError('Could not submit review', result.error);
      else {
        setRatingTarget(null);
        showSuccess('Thanks!', 'Your rating and review have been saved.');
      }
    } finally {
      setRatingSubmitting(false);
    }
  }

  function renderBooking(booking) {
    const isOwner = booking.ownerId === user?.id;
    const dueLabel = formatDueLabel(booking.dueDate, new Date(), booking.status);
    const overdue = isOverdue(booking.dueDate, new Date(), booking.status);
    const dueToday = isDueToday(booking.dueDate) && ['approved', 'active', 'returnSubmitted'].includes(booking.status);
    const revieweeId = isOwner ? booking.borrowerId : booking.ownerId;
    const revieweeName = isOwner ? booking.borrowerName : booking.ownerName;
    const canRate = booking.status === 'completed' && !hasReviewed(booking.id, user?.id);

    return (
      <View
        key={booking.id}
        style={[
          styles.bookingCard,
          {
            backgroundColor: colors.card,
            borderColor: overdue ? colors.dangerRed : colors.border,
            borderRadius: borderRadius.lg,
          },
          shadows.card,
        ]}
      >
        <View style={styles.bookingTop}>
          <ToolImage image={booking.toolImage} style={[styles.thumb, { borderRadius: borderRadius.sm }]} emojiSize={28} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.toolName, { color: colors.text, fontSize: fontSizes.lg }]}>{booking.toolName}</Text>
            <Text style={[styles.sub, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
              {isOwner ? `Requested by ${booking.borrowerName}` : `Owner: ${booking.ownerName}`}
            </Text>
            <Text style={[styles.sub, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
              {formatShortDate(booking.startDate)} – {formatShortDate(booking.endDate)}
              {' · '}{booking.pricing?.days || 1} day{booking.pricing?.days === 1 ? '' : 's'}
            </Text>
          </View>
          <View style={[styles.rolePill, { backgroundColor: colors.secondaryGreen }]}>
            <Text style={[styles.roleText, { color: colors.primaryGreen, fontSize: fontSizes.xs }]}>
              {isOwner ? 'Lending' : 'Borrowing'}
            </Text>
          </View>
        </View>

        <View style={styles.badgeRow}>
          <StatusBadge status={booking.status} dueLabel={['pending', 'cancelled', 'rejected'].includes(booking.status) ? null : dueLabel} />
          {booking.payment?.status === 'paid_simulated' ? (
            <View style={[styles.payBadge, { backgroundColor: colors.softGreen }]}>
              <Text style={[styles.payText, { color: colors.successGreen, fontSize: fontSizes.xs }]}>
                Simulated paid · ${booking.payment.deposit} deposit held
              </Text>
            </View>
          ) : null}
        </View>

        {(dueToday || overdue) ? (
          <View style={[styles.dueAlert, { backgroundColor: overdue ? '#FEF2F2' : '#FFF5E6' }]}>
            <Ionicons name="alarm-outline" size={16} color={overdue ? colors.dangerRed : colors.warningOrange} />
            <Text style={[styles.dueAlertText, { color: overdue ? colors.dangerRed : colors.warningOrange, fontSize: fontSizes.sm }]}>
              {overdue ? 'Overdue return — please arrange handover today.' : 'Due today — remember to return the tool.'}
            </Text>
          </View>
        ) : null}

        {booking.message ? (
          <Text style={[styles.message, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
            “{booking.message}”
          </Text>
        ) : null}

        <View style={styles.cardFooter}>
          <Text style={[styles.total, { color: colors.text, fontSize: fontSizes.sm }]}>
            Total ${booking.pricing?.total ?? 0} <Text style={{ color: colors.mutedText, fontWeight: '500' }}>(deposit ${booking.pricing?.deposit ?? 0})</Text>
          </Text>
          <Text style={[styles.total, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
            {dueLabel}
          </Text>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          {booking.status === 'pending' && isOwner ? (
            <>
              <AppButton title="Approve" onPress={() => handleApprove(booking)} style={styles.actionBtn} />
              <AppButton title="Reject" variant="outline" onPress={() => handleReject(booking)} style={styles.actionBtn} />
            </>
          ) : null}
          {booking.status === 'pending' && !isOwner ? (
            <AppButton title="Cancel Request" variant="outline" onPress={() => handleCancel(booking)} />
          ) : null}
          {booking.status === 'approved' && !isOwner ? (
            <AppButton title="Pay Deposit (Simulated)" onPress={() => navigation.navigate('PaymentSummary', { bookingId: booking.id })} />
          ) : null}
          {booking.status === 'approved' && isOwner ? (
            <Text style={[styles.hint, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
              Waiting for {booking.borrowerName} to complete the simulated payment.
            </Text>
          ) : null}
          {['active', 'returnSubmitted'].includes(booking.status) ? (
            <AppButton
              title={isOwner ? 'Inspect & Confirm Return' : 'Condition Photos & Return'}
              onPress={() => navigation.navigate('ReturnManagement', { bookingId: booking.id })}
            />
          ) : null}
          {canRate ? (
            <AppButton
              title={`Rate ${revieweeName}`}
              variant="secondary"
              onPress={() => setRatingTarget({ booking, revieweeId, revieweeName })}
            />
          ) : null}
          {booking.damageReport ? (
            <Text style={[styles.damage, { color: colors.dangerRed, fontSize: fontSizes.xs }]}>
              Damage reported: {booking.damageReport.note}
            </Text>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.text, fontSize: fontSizes.xl }]}>My Bookings</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
          Track borrowing requests, returns and refundable deposits.
        </Text>

        {/* Return deadlines summary (Prompt 20) */}
        {(dueSummary.overdue.length || dueSummary.dueToday.length || dueSummary.upcoming.length) ? (
          <View style={[styles.deadlinesCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: borderRadius.lg }]}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSizes.md }]}>Return deadlines</Text>
            {dueSummary.overdue.map((b) => (
              <Text key={`o_${b.id}`} style={[styles.deadlineRow, { color: colors.dangerRed, fontSize: fontSizes.sm }]}>
                🔴 {b.toolName} — {formatDueLabel(b.dueDate, new Date(), b.status)}
              </Text>
            ))}
            {dueSummary.dueToday.map((b) => (
              <Text key={`t_${b.id}`} style={[styles.deadlineRow, { color: colors.warningOrange, fontSize: fontSizes.sm }]}>
                🟠 {b.toolName} — Due today
              </Text>
            ))}
            {dueSummary.upcoming.map((b) => (
              <Text key={`u_${b.id}`} style={[styles.deadlineRow, { color: colors.primaryGreen, fontSize: fontSizes.sm }]}>
                🟢 {b.toolName} — {formatDueLabel(b.dueDate)}
              </Text>
            ))}
          </View>
        ) : null}

        {loading ? (
          <Text style={[styles.hint, { color: colors.mutedText, fontSize: fontSizes.sm }]}>Loading bookings...</Text>
        ) : myBookings.length === 0 ? (
          <EmptyState
            emoji="📅"
            title="No bookings yet"
            message="Explore tools in your neighbourhood and send your first borrow request."
            action={<AppButton title="Explore Tools" onPress={() => navigation.navigate('Explore')} />}
          />
        ) : (
          SECTIONS.map(({ key, title }) => {
            const list = grouped[key];
            if (!list.length) return null;
            return (
              <View key={key} style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSizes.lg }]}>
                  {title} ({list.length})
                </Text>
                {list.map(renderBooking)}
              </View>
            );
          })
        )}
      </ScrollView>

      <RatingDialog
        visible={Boolean(ratingTarget)}
        title={ratingTarget ? `Rate ${ratingTarget.revieweeName}` : 'Rate experience'}
        onClose={() => setRatingTarget(null)}
        onSubmit={handleRatingSubmit}
        submitting={ratingSubmitting}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  title: { fontWeight: '800' },
  subtitle: { marginTop: 4, marginBottom: 18 },
  deadlinesCard: { borderWidth: 1, padding: 16, marginBottom: 18 },
  sectionTitle: { fontWeight: '800', marginBottom: 12 },
  deadlineRow: { marginBottom: 6, fontWeight: '600' },
  section: { marginBottom: 20 },
  bookingCard: { borderWidth: 1, padding: 16, marginBottom: 14 },
  bookingTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 56, height: 56 },
  toolName: { fontWeight: '700' },
  sub: { marginTop: 2 },
  rolePill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  roleText: { fontWeight: '700' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  payBadge: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999 },
  payText: { fontWeight: '700' },
  dueAlert: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, marginTop: 10 },
  dueAlertText: { flex: 1, fontWeight: '600' },
  message: { fontStyle: 'italic', marginTop: 10, lineHeight: 19 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#E9F0EC' },
  total: { fontWeight: '700' },
  actions: { marginTop: 12, gap: 8, flexDirection: 'row', flexWrap: 'wrap' },
  actionBtn: { flex: 1 },
  hint: {},
  damage: { fontWeight: '600' },
});
