import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTools } from '../../context/ToolsContext';
import { useBookings } from '../../context/BookingsContext';
import { useReviews } from '../../context/ReviewsContext';
import { useTheme } from '../../context/ThemeContext';
import { ToolImage } from '../../components/ToolCard';
import RatingStars from '../../components/RatingStars';
import AppButton from '../../components/AppButton';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { formatShortDate } from '../../utils/dateUtils';
import { confirmAction, showSuccess } from '../../utils/feedback';

export default function ProfileScreen({ navigation }) {
  const { colors, spacing, borderRadius, fontSizes, shadows } = useTheme();
  const { user, logout } = useAuth();
  const { myTools } = useTools();
  const { myBookings } = useBookings();
  const { getAverageRating, getReviewsForUser } = useReviews();

  const rating = getAverageRating(user?.id);
  const reviews = getReviewsForUser(user?.id);
  const borrowed = myBookings.filter((b) => b.borrowerId === user?.id);
  const lending = myBookings.filter((b) => b.ownerId === user?.id);

  const avatar = user?.photo ? (
    <Image source={{ uri: user.photo }} style={styles.avatarImage} />
  ) : (
    <View style={[styles.avatarFallback, { backgroundColor: colors.primaryGreen }]}>
      <Text style={styles.avatarInitial}>{(user?.name || 'T').charAt(0).toUpperCase()}</Text>
    </View>
  );

  function confirmLogout() {
    confirmAction({
      title: 'Log out?',
      message: 'You can log back in anytime with your email and password.',
      confirmLabel: 'Log out',
      onConfirm: async () => {
        await logout();
        showSuccess('Logged out', 'You have been signed out. Log in anytime to continue.');
      },
    });
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, { backgroundColor: colors.primaryGreen, borderBottomLeftRadius: borderRadius.xl, borderBottomRightRadius: borderRadius.xl }]}>
          <View style={styles.headerTop}>
            {avatar}
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.white, fontSize: fontSizes.xl }]}>{user?.name}</Text>
              <Text style={[styles.info, { color: '#D8F0E1', fontSize: fontSizes.sm }]}>{user?.email}</Text>
              <Text style={[styles.info, { color: '#D8F0E1', fontSize: fontSizes.sm }]}>{user?.phone}</Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={13} color="#D8F0E1" />
                <Text style={[styles.info, { color: '#D8F0E1', fontSize: fontSizes.xs }]}>{user?.location}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('EditProfile')} style={styles.editIcon}>
              <Ionicons name="create-outline" size={20} color={colors.white} />
            </TouchableOpacity>
          </View>

          <View style={[styles.statsRow, { backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: borderRadius.md }]}>
            <Stat value={String(myTools.length)} label="Listed" />
            <Stat value={String(borrowed.length)} label="Borrowed" />
            <Stat value={String(lending.length)} label="Lending" />
            <Stat value={rating.count ? rating.average.toFixed(1) : '—'} label="Rating" />
          </View>
        </View>

        <View style={styles.body}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: borderRadius.lg }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSizes.lg }]}>Neighbour rating</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Reviews', { userId: user?.id })}>
                <Text style={[styles.link, { color: colors.primaryGreen, fontSize: fontSizes.sm }]}>All reviews</Text>
              </TouchableOpacity>
            </View>
            <RatingStars value={rating.average} size={24} showValue />
            <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
              {rating.count ? `Based on ${rating.count} review${rating.count === 1 ? '' : 's'}` : 'No reviews yet — complete a booking to earn your first rating.'}
            </Text>
            {reviews.length ? (
              <View style={styles.reviewPreview}>
                <Text style={[styles.reviewQuote, { color: colors.text, fontSize: fontSizes.sm }]}>
                  “{reviews[0].comment || `${reviews[0].rating} stars`}” — {reviews[0].reviewerName}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Listed tools */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSizes.lg }]}>My listed tools ({myTools.length})</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Add Tool')}>
              <Text style={[styles.link, { color: colors.primaryGreen, fontSize: fontSizes.sm }]}>+ Add tool</Text>
            </TouchableOpacity>
          </View>
          {myTools.length ? myTools.map((tool) => (
            <TouchableOpacity
              key={tool.id}
              onPress={() => navigation.navigate('ToolDetails', { toolId: tool.id })}
              style={[styles.listRow, { backgroundColor: colors.card, borderRadius: borderRadius.md }, shadows.card]}
            >
              <ToolImage image={tool.image} style={styles.rowThumb} emojiSize={26} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.text, fontSize: fontSizes.md }]}>{tool.name}</Text>
                <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
                  ${tool.dailyPrice}/day · ${tool.deposit} deposit · {tool.available !== false ? 'Available' : 'Unavailable'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedText} />
            </TouchableOpacity>
          )) : (
            <EmptyState emoji="🧰" title="No tools listed yet" message="List a tool your neighbours can borrow." />
          )}

          {/* Borrowed tools */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSizes.lg }]}>Borrowed tools ({borrowed.length})</Text>
          </View>
          {borrowed.length ? borrowed.map((b) => (
            <TouchableOpacity
              key={b.id}
              onPress={() => navigation.navigate('My Bookings')}
              style={[styles.listRow, { backgroundColor: colors.card, borderRadius: borderRadius.md }, shadows.card]}
            >
              <ToolImage image={b.toolImage} style={styles.rowThumb} emojiSize={26} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.text, fontSize: fontSizes.md }]}>{b.toolName}</Text>
                <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
                  {formatShortDate(b.startDate)} – {formatShortDate(b.endDate)} · {b.ownerName}
                </Text>
              </View>
              <StatusBadge status={b.status} />
            </TouchableOpacity>
          )) : (
            <EmptyState emoji="🤝" title="Nothing borrowed yet" message="Find a tool in Explore and send a request." />
          )}

          {/* Lending history */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSizes.lg }]}>Lending history ({lending.length})</Text>
          </View>
          {lending.length ? lending.map((b) => (
            <TouchableOpacity
              key={b.id}
              onPress={() => navigation.navigate('My Bookings')}
              style={[styles.listRow, { backgroundColor: colors.card, borderRadius: borderRadius.md }, shadows.card]}
            >
              <ToolImage image={b.toolImage} style={styles.rowThumb} emojiSize={26} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.text, fontSize: fontSizes.md }]}>{b.toolName}</Text>
                <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
                  {b.borrowerName} · {formatShortDate(b.startDate)} – {formatShortDate(b.endDate)}
                </Text>
              </View>
              <StatusBadge status={b.status} />
            </TouchableOpacity>
          )) : (
            <EmptyState emoji="📒" title="No lending history yet" message="Requests from neighbours will appear here." />
          )}

          <View style={styles.actions}>
            <AppButton title="Edit Profile" variant="outline" onPress={() => navigation.navigate('EditProfile')} />
            <View style={{ height: spacing.sm }} />
            <AppButton title="Log out" variant="danger" onPress={confirmLogout} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label }) {
  const { colors, fontSizes } = useTheme();
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: colors.white, fontSize: fontSizes.lg }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: '#D8F0E1', fontSize: fontSizes.xs }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: 40 },
  header: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 20 },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarImage: { width: 68, height: 68, borderRadius: 34 },
  avatarFallback: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: '#FFFFFF', fontSize: 28, fontWeight: '800' },
  name: { fontWeight: '800' },
  info: { marginTop: 2 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  editIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  statsRow: { flexDirection: 'row', marginTop: 18, paddingVertical: 12 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontWeight: '800' },
  statLabel: { marginTop: 2 },
  body: { paddingHorizontal: 20, paddingTop: 18 },
  card: { borderWidth: 1, padding: 16, marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontWeight: '800' },
  link: { fontWeight: '700' },
  muted: {},
  reviewPreview: { marginTop: 10, padding: 10, borderRadius: 10, backgroundColor: '#F6FAF7' },
  reviewQuote: { fontStyle: 'italic', lineHeight: 20 },
  listRow: { flexDirection: 'row', alignItems: 'center', padding: 12, marginBottom: 10, gap: 12 },
  rowThumb: { width: 48, height: 48 },
  rowTitle: { fontWeight: '700' },
  actions: { marginTop: 8 },
});
