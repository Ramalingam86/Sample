import React, { useState } from 'react';
import { View, Text, ScrollView, SafeAreaView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useBookings } from '../../context/BookingsContext';
import { useTheme } from '../../context/ThemeContext';
import { formatDisplayDate } from '../../utils/dateUtils';
import { PAYMENT_MODE } from '../../utils/paymentService';
import { showError, showSimulated } from '../../utils/feedback';
import AppButton from '../../components/AppButton';
import EmptyState from '../../components/EmptyState';

export default function PaymentSummaryScreen({ navigation, route }) {
  const { colors, spacing, borderRadius, fontSizes } = useTheme();
  const { myBookings, payBooking } = useBookings();
  const booking = myBookings.find((b) => b.id === route.params.bookingId);
  const [processing, setProcessing] = useState(false);

  if (!booking) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState emoji="💳" title="Booking not found" message="This booking is no longer available." />
      </SafeAreaView>
    );
  }

  const pricing = booking.pricing || {};

  async function handlePay() {
    setProcessing(true);
    try {
      const result = await payBooking(booking.id);
      if (!result.ok) {
        showError('Payment not completed', result.error || 'Please try again.');
        return;
      }
      showSimulated(
        'SIMULATED PAYMENT SUCCESSFUL',
        `No real funds were charged. Transaction ID: ${result.payment?.transactionId || 'SIMULATED'}. Your $${pricing.deposit ?? 0} deposit is held (simulated).`,
        [{ text: 'OK', onPress: () => navigation.replace('ReturnManagement', { bookingId: booking.id }) }],
      );
    } finally {
      setProcessing(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.simBanner, { backgroundColor: '#FFF5E6', borderColor: '#F6D8A8', borderRadius: borderRadius.md }]}>
          <Ionicons name="information-circle-outline" size={18} color={colors.warningOrange} />
          <Text style={[styles.simText, { color: colors.warningOrange, fontSize: fontSizes.sm }]}>
            SIMULATED PAYMENT ({PAYMENT_MODE}) — For testing only. No real transaction or charge will occur.
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: borderRadius.lg }]}>
          <Text style={[styles.section, { color: colors.text, fontSize: fontSizes.lg }]}>Payment summary</Text>
          <Text style={[styles.tool, { color: colors.primaryGreen, fontSize: fontSizes.xl }]}>{booking.toolName}</Text>
          <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
            {formatDisplayDate(booking.startDate)} – {formatDisplayDate(booking.endDate)} · {booking.ownerName}
          </Text>

          <View style={styles.divider} />

          <Row label={`Rental charges (${pricing.days || 1} ${pricing.days === 1 ? 'day' : 'days'}${pricing.isWeekend ? ', weekend rate' : ''})`} value={`$${pricing.rentalCost ?? 0}`} />
          <Row label="Refundable security deposit" value={`$${pricing.deposit ?? 0}`} />
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: colors.text, fontSize: fontSizes.lg }]}>Total amount</Text>
            <Text style={[styles.totalValue, { color: colors.primaryGreen, fontSize: fontSizes.xxl }]}>${pricing.total ?? 0}</Text>
          </View>

          <View style={[styles.note, { backgroundColor: colors.softGreen, borderRadius: borderRadius.md }]}>
            <Ionicons name="shield-checkmark-outline" size={16} color={colors.successGreen} />
            <Text style={[styles.noteText, { color: colors.successGreen, fontSize: fontSizes.sm }]}>
              Your ${pricing.deposit ?? 0} deposit is held only as a refundable security amount and returned after the owner confirms the tool's condition.
            </Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: borderRadius.lg }]}>
          <Text style={[styles.section, { color: colors.text, fontSize: fontSizes.md }]}>Payment method</Text>
          <View style={styles.methodRow}>
            <Ionicons name="wallet-outline" size={20} color={colors.primaryGreen} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.methodTitle, { color: colors.text, fontSize: fontSizes.md }]}>Simulated Wallet</Text>
              <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
                Razorpay-ready payment service · no real funds moved
              </Text>
            </View>
          </View>
        </View>

        <View style={{ height: spacing.lg }} />
        <AppButton
          title={`Pay $${pricing.total ?? 0} (Simulated)`}
          onPress={handlePay}
          loading={processing}
        />
        <View style={{ height: spacing.sm }} />
        <AppButton title="Back" variant="ghost" onPress={() => navigation.goBack()} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, muted }) {
  const { colors, fontSizes } = useTheme();
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, { color: muted ? colors.mutedText : colors.text, fontSize: fontSizes.sm }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: colors.text, fontSize: fontSizes.md }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  simBanner: { flexDirection: 'row', alignItems: 'flex-start', borderWidth: 1, padding: 12, gap: 8, marginBottom: 16 },
  simText: { flex: 1, fontWeight: '600', lineHeight: 19 },
  card: { borderWidth: 1, padding: 18, marginBottom: 14 },
  section: { fontWeight: '800', marginBottom: 10 },
  tool: { fontWeight: '800' },
  muted: { lineHeight: 19 },
  divider: { height: 1, backgroundColor: '#E9F0EC', marginVertical: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10, gap: 10 },
  rowLabel: { flex: 1 },
  rowValue: { fontWeight: '700' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontWeight: '700' },
  totalValue: { fontWeight: '800' },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12, marginTop: 14 },
  noteText: { flex: 1, lineHeight: 19 },
  methodRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  methodTitle: { fontWeight: '700' },
});
