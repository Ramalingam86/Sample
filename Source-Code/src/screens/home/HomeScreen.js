import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTools } from '../../context/ToolsContext';
import { useTheme } from '../../context/ThemeContext';
import { useBookings } from '../../context/BookingsContext';
import { CATEGORIES } from '../../utils/sampleTools';
import { formatLongDate, isDueToday, isOverdue } from '../../utils/dateUtils';
import ToolCard from '../../components/ToolCard';
import CategoryChips from '../../components/CategoryChips';
import EmptyState from '../../components/EmptyState';
import { confirmAction, showSuccess, showToast } from '../../utils/feedback';

const CATEGORY_EMOJI = {
  'Power Tools': '🔌',
  Gardening: '🌱',
  Cleaning: '🧽',
  Construction: '🏗️',
  'Home Repair': '🔧',
};

export default function HomeScreen({ navigation }) {
  const { colors, borderRadius, fontSizes, shadows } = useTheme();
  const { user, logout } = useAuth();
  const { tools, loading } = useTools();
  const { myBookings } = useBookings();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(null);

  const reminders = myBookings.filter(
    (b) => !['completed', 'cancelled', 'rejected', 'pending'].includes(b.status)
      && (isDueToday(b.dueDate) || isOverdue(b.dueDate, new Date(), b.status)),
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tools.filter((t) => {
      if (category && t.category !== category) return false;
      if (!q) return true;
      return `${t.name} ${t.category} ${t.description} ${t.location} ${t.ownerName}`.toLowerCase().includes(q);
    });
  }, [tools, search, category]);

  const recentlyAdded = useMemo(
    () => [...filtered].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 3),
    [filtered],
  );
  const nearbyAvailable = useMemo(
    () => filtered.filter((t) => t.available !== false).slice(0, 4),
    [filtered],
  );

  function confirmLogout() {
    confirmAction({
      title: 'Log out?',
      message: 'You will stay signed out until you log in again.',
      confirmLabel: 'Log out',
      onConfirm: async () => {
        await logout();
        showSuccess('Logged out', 'You have been signed out. Log in anytime to continue.');
      },
    });
  }

  function selectCategory(cat) {
    const next = category === cat ? null : cat;
    setCategory(next);
    showToast('info', next ? `Category: ${next}` : 'All categories', next ? 'Home listings filtered.' : 'Category filter cleared.');
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: colors.primaryGreen, borderBottomLeftRadius: borderRadius.xl, borderBottomRightRadius: borderRadius.xl }]}>
          <View style={styles.headerTop}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.greeting, { color: '#D8F0E1', fontSize: fontSizes.sm }]}>
                {formatLongDate(new Date())}
              </Text>
              <Text style={[styles.title, { color: colors.white, fontSize: fontSizes.xl }]}>
                Hi, {user?.name || 'Neighbour'} 👋
              </Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={14} color="#D8F0E1" />
                <Text style={[styles.location, { color: '#D8F0E1', fontSize: fontSizes.sm }]}>
                  {user?.location || 'Your neighbourhood'}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={confirmLogout} style={[styles.logout, { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: borderRadius.md }]}>
              <Ionicons name="log-out-outline" size={22} color={colors.white} />
            </TouchableOpacity>
          </View>

          <View style={[styles.searchBar, { backgroundColor: colors.white, borderRadius: borderRadius.md }]}>
            <Ionicons name="search-outline" size={18} color={colors.mutedText} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search drills, ladders, trimmers..."
              placeholderTextColor={colors.mutedText}
              style={[styles.searchInput, { color: colors.text, fontSize: fontSizes.md }]}
            />
            {search ? (
              <TouchableOpacity onPress={() => { setSearch(''); showToast('info', 'Search cleared', 'Showing all neighbourhood tools.'); }}>
                <Ionicons name="close-circle" size={18} color={colors.mutedText} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={styles.body}>
          {reminders.length > 0 ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('My Bookings')}
              style={[styles.reminderBanner, { backgroundColor: '#FFF5E6', borderColor: '#F6D8A8', borderRadius: borderRadius.md }]}
            >
              <Ionicons name="alarm-outline" size={20} color={colors.warningOrange} />
              <Text style={[styles.reminderText, { color: colors.warningOrange, fontSize: fontSizes.sm }]}>
                {reminders.length} tool{reminders.length > 1 ? 's' : ''} due back soon. Tap to manage returns.
              </Text>
            </TouchableOpacity>
          ) : null}

          {/* Popular categories */}
          <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSizes.lg }]}>
            Popular categories
          </Text>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                onPress={() => selectCategory(cat)}
                style={[
                  styles.categoryTile,
                  {
                    backgroundColor: category === cat ? colors.primaryGreen : colors.card,
                    borderColor: category === cat ? colors.primaryGreen : colors.border,
                    borderRadius: borderRadius.md,
                  },
                  shadows.card,
                ]}
              >
                <Text style={styles.categoryEmoji}>{CATEGORY_EMOJI[cat] || '🧰'}</Text>
                <Text style={[styles.categoryLabel, { color: category === cat ? colors.white : colors.text, fontSize: fontSizes.xs }]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.chipRow}>
            <CategoryChips categories={CATEGORIES} selected={category} onSelect={setCategory} />
          </View>

          {/* Recently added */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSizes.lg }]}>
              Recently added
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Explore')}>
              <Text style={[styles.seeAll, { color: colors.primaryGreen, fontSize: fontSizes.sm }]}>See all</Text>
            </TouchableOpacity>
          </View>
          {loading ? (
            <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.sm }]}>Loading tools...</Text>
          ) : recentlyAdded.length ? (
            recentlyAdded.map((tool) => (
              <ToolCard key={tool.id} tool={tool} compact onPress={() => navigation.navigate('ToolDetails', { toolId: tool.id })} />
            ))
          ) : (
            <EmptyState emoji="🔎" title="No tools found" message="Try a different search or category." />
          )}

          {/* Nearby available */}
          {nearbyAvailable.length ? (
            <>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSizes.lg }]}>
                  Nearby available
                </Text>
                <Text style={[styles.muted, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
                  {nearbyAvailable.length} tool{nearbyAvailable.length > 1 ? 's' : ''}
                </Text>
              </View>
              {nearbyAvailable.map((tool) => (
                <ToolCard key={`near_${tool.id}`} tool={tool} onPress={() => navigation.navigate('ToolDetails', { toolId: tool.id })} />
              ))}
            </>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: 32 },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start' },
  greeting: { marginBottom: 4 },
  title: { fontWeight: '800', marginBottom: 4 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  location: { fontWeight: '500' },
  logout: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  searchBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, height: 46, marginTop: 18, gap: 10 },
  searchInput: { flex: 1 },
  body: { paddingHorizontal: 20, paddingTop: 18 },
  reminderBanner: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, padding: 12, marginBottom: 16, gap: 10 },
  reminderText: { flex: 1, fontWeight: '600' },
  sectionTitle: { fontWeight: '800', marginBottom: 12 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  categoryTile: { width: '30%', borderWidth: 1, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  categoryEmoji: { fontSize: 24, marginBottom: 6 },
  categoryLabel: { fontWeight: '600', textAlign: 'center' },
  chipRow: { marginBottom: 18 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, marginBottom: 12 },
  seeAll: { fontWeight: '700' },
  muted: {},
});
