import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  Modal,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useBookings } from '../../context/BookingsContext';
import { useTheme } from '../../context/ThemeContext';
import { formatDueLabel, formatDisplayDate, isDueToday, isOverdue } from '../../utils/dateUtils';
import AppButton from '../../components/AppButton';
import AppTextInput from '../../components/AppTextInput';
import PhotoPicker from '../../components/PhotoPicker';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { confirmAction, showError, showSuccess, showWarning } from '../../utils/feedback';

function PhotoGrid({ photos, onPress, emptyText }) {
  const { colors, spacing, borderRadius, fontSizes } = useTheme();
  if (!photos?.length) {
    return <Text style={[styles.emptyPhotos, { color: colors.mutedText, fontSize: fontSizes.xs }]}>{emptyText}</Text>;
  }
  return (
    <View style={[styles.photoGrid, { marginTop: spacing.sm }]}>
      {photos.map((uri, index) => (
        <TouchableOpacity key={`${uri}_${index}`} onPress={() => onPress(uri)}>
          <Image source={{ uri }} style={[styles.photoThumb, { borderRadius: borderRadius.md }]} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function ReturnManagementScreen({ navigation, route }) {
  const { colors, spacing, borderRadius, fontSizes } = useTheme();
  const { user } = useAuth();
  const { myBookings, saveConditionPhotos, submitReturn, confirmReturn } = useBookings();
  const booking = myBookings.find((b) => b.id === route.params.bookingId);
  const [damageNote, setDamageNote] = useState('');
  const [previewUri, setPreviewUri] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!booking) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <EmptyState emoji="📦" title="Booking not found" message="This return record is no longer available." />
      </SafeAreaView>
    );
  }

  const isOwner = booking.ownerId === user?.id;
  const isBorrower = booking.borrowerId === user?.id;
  const overdue = isOverdue(booking.dueDate, new Date(), booking.status);
  const dueToday = isDueToday(booking.dueDate) && ['active', 'returnSubmitted'].includes(booking.status);
  const dueLabel = formatDueLabel(booking.dueDate, new Date(), booking.status);
  const completed = booking.status === 'completed';

  function handlePhotos(stage, photos) {
    const result = saveConditionPhotos(booking.id, stage, photos);
    if (!result.ok) showError('Could not save photos', result.error);
  }

  function handleReturnTool() {
    confirmAction({
      title: 'Return tool?',
      message: 'Confirm you have handed the tool back and uploaded return condition photos.',
      confirmLabel: 'Return Tool',
      destructive: false,
      onConfirm: () => {
        const result = submitReturn(booking.id);
        if (!result.ok) showError('Could not return tool', result.error);
        else showSuccess('Return submitted', 'The owner can now inspect the photos and confirm the return.');
      },
    });
  }

  function handleConfirmReturn() {
    const report = damageNote.trim() || null;
    confirmAction({
      title: report ? 'Confirm return & report damage?' : 'Confirm return?',
      message: report
        ? 'The deposit will be marked as disputed due to the reported damage.'
        : 'The booking will be completed and the refundable deposit marked as refunded (simulated).',
      confirmLabel: 'Confirm Return',
      destructive: false,
      onConfirm: () => {
        const result = confirmReturn(booking.id, report);
        if (!result.ok) showError('Could not confirm', result.error);
        else if (report) {
          showWarning('Return confirmed with damage report', 'Damage report saved and deposit marked as disputed.');
        } else {
          showSuccess('Return confirmed', 'Deposit refund recorded (simulated).');
        }
      },
    });
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: borderRadius.lg }]}>
          <Text style={[styles.tool, { color: colors.text, fontSize: fontSizes.xl }]}>{booking.toolName}</Text>
          <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
            {formatDisplayDate(booking.startDate)} – {formatDisplayDate(booking.endDate)}
            {' · '}{isOwner ? `Borrower: ${booking.borrowerName}` : `Owner: ${booking.ownerName}`}
          </Text>
          <View style={styles.badgeRow}>
            <StatusBadge status={booking.status} dueLabel={completed ? null : dueLabel} />
            {booking.payment?.refundStatus ? (
              <View style={[styles.refundPill, { backgroundColor: colors.softGreen }]}>
                <Text style={[styles.refundText, { color: colors.successGreen, fontSize: fontSizes.xs }]}>
                  Deposit: {booking.payment.refundStatus}
                </Text>
              </View>
            ) : null}
          </View>

          {(dueToday || overdue) && !completed ? (
            <View style={[styles.dueAlert, { backgroundColor: overdue ? '#FEF2F2' : '#FFF5E6' }]}>
              <Ionicons name="alarm-outline" size={18} color={overdue ? colors.dangerRed : colors.warningOrange} />
              <Text style={[styles.dueText, { color: overdue ? colors.dangerRed : colors.warningOrange, fontSize: fontSizes.sm }]}>
                {overdue ? 'Overdue — please return this tool as soon as possible.' : 'Due today — return reminder scheduled.'}
              </Text>
            </View>
          ) : null}
          {!completed ? (
            <Text style={[styles.hint, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
              Local return reminders are scheduled for the day before and morning of the due date.
            </Text>
          ) : null}
        </View>

        {/* Condition photos: before borrowing */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: borderRadius.lg }]}>
          <Text style={[styles.section, { color: colors.text, fontSize: fontSizes.lg }]}>Before borrowing 📸</Text>
          <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
            Borrower documents the tool's condition at handover.
          </Text>
          {isBorrower && !completed ? (
            <View style={{ marginTop: 12 }}>
              <PhotoPicker
                label="Handover photos"
                photos={booking.beforePhotos || []}
                onPhotosChange={(photos) => handlePhotos('before', photos)}
                max={3}
              />
            </View>
          ) : null}
          <PhotoGrid
            photos={booking.beforePhotos}
            onPress={setPreviewUri}
            emptyText="No handover photos uploaded yet"
          />
        </View>

        {/* Condition photos: after returning */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: borderRadius.lg }]}>
          <Text style={[styles.section, { color: colors.text, fontSize: fontSizes.lg }]}>After returning 📸</Text>
          <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
            Borrower uploads return condition photos for the owner to inspect.
          </Text>
          {isBorrower && !completed ? (
            <View style={{ marginTop: 12 }}>
              <PhotoPicker
                label="Return photos"
                photos={booking.afterPhotos || []}
                onPhotosChange={(photos) => handlePhotos('after', photos)}
                max={3}
              />
            </View>
          ) : null}
          <PhotoGrid
            photos={booking.afterPhotos}
            onPress={setPreviewUri}
            emptyText="No return photos uploaded yet"
          />
        </View>

        {/* Damage report / owner inspection */}
        {isOwner && !completed ? (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: borderRadius.lg }]}>
            <Text style={[styles.section, { color: colors.text, fontSize: fontSizes.lg }]}>Owner inspection</Text>
            <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
              Tap any photo above to inspect it. Report damage if anything is broken or missing.
            </Text>
            <View style={{ marginTop: 12 }}>
              <AppTextInput
                label="Damage report (optional)"
                value={damageNote}
                onChangeText={setDamageNote}
                placeholder="Describe any damage to dispute the deposit"
                multiline
                numberOfLines={3}
                autoCapitalize="sentences"
              />
            </View>
          </View>
        ) : null}

        {completed && booking.damageReport ? (
          <View style={[styles.card, { backgroundColor: '#FEF2F2', borderColor: colors.dangerRed, borderRadius: borderRadius.lg }]}>
            <Text style={[styles.section, { color: colors.dangerRed, fontSize: fontSizes.md }]}>Damage reported</Text>
            <Text style={[styles.muted, { color: colors.dangerRed, fontSize: fontSizes.sm }]}>{booking.damageReport.note}</Text>
          </View>
        ) : null}

        {/* Actions */}
        {!completed ? (
          <View style={{ marginTop: spacing.md }}>
            {isBorrower && booking.status === 'active' ? (
              <AppButton title="Return Tool" onPress={handleReturnTool} />
            ) : null}
            {isBorrower && booking.status === 'returnSubmitted' ? (
              <Text style={[styles.statusNote, { color: colors.warningOrange, fontSize: fontSizes.sm }]}>
                Waiting for {booking.ownerName} to confirm your return.
              </Text>
            ) : null}
            {isOwner && ['active', 'returnSubmitted'].includes(booking.status) ? (
              <AppButton title="Confirm Return" onPress={handleConfirmReturn} />
            ) : null}
            <View style={{ height: spacing.sm }} />
            <AppButton title="Back to Bookings" variant="outline" onPress={() => navigation.goBack()} />
          </View>
        ) : (
          <View style={{ marginTop: spacing.md }}>
            <AppButton title="Back to Bookings" onPress={() => navigation.goBack()} />
          </View>
        )}
      </ScrollView>

      <Modal visible={Boolean(previewUri)} transparent onRequestClose={() => setPreviewUri(null)}>
        <View style={[styles.previewOverlay, { backgroundColor: colors.overlay }]}>
          <TouchableOpacity activeOpacity={1} onPress={() => setPreviewUri(null)} style={styles.previewClose}>
            <Ionicons name="close-circle" size={36} color={colors.white} />
          </TouchableOpacity>
          {previewUri ? <Image source={{ uri: previewUri }} style={styles.previewImage} resizeMode="contain" /> : null}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  card: { borderWidth: 1, padding: 18, marginBottom: 14 },
  tool: { fontWeight: '800', marginBottom: 4 },
  section: { fontWeight: '800', marginBottom: 6 },
  muted: { lineHeight: 20 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  refundPill: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999 },
  refundText: { fontWeight: '700' },
  dueAlert: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, marginTop: 12 },
  dueText: { flex: 1, fontWeight: '600' },
  hint: { marginTop: 8, lineHeight: 17 },
  emptyPhotos: { marginTop: 10, fontStyle: 'italic' },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoThumb: { width: 78, height: 78 },
  statusNote: { textAlign: 'center', fontWeight: '600' },
  previewOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  previewClose: { position: 'absolute', top: 40, right: 20, zIndex: 2 },
  previewImage: { width: '100%', height: '75%' },
});
