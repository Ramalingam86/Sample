import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTools } from '../../context/ToolsContext';
import { useTheme } from '../../context/ThemeContext';
import { CATEGORIES } from '../../utils/sampleTools';
import ToolCard from '../../components/ToolCard';
import CategoryChips from '../../components/CategoryChips';
import EmptyState from '../../components/EmptyState';
import { showToast } from '../../utils/feedback';

export default function ExploreScreen({ navigation }) {
  const { colors, spacing, borderRadius, fontSizes, shadows } = useTheme();
  const { tools, loading } = useTools();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(null);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tools.filter((t) => {
      if (category && t.category !== category) return false;
      if (onlyAvailable && t.available === false) return false;
      if (!q) return true;
      return `${t.name} ${t.category} ${t.description} ${t.location} ${t.ownerName}`.toLowerCase().includes(q);
    });
  }, [tools, search, category, onlyAvailable]);

  const renderItem = ({ item }) => (
    <ToolCard tool={item} onPress={() => navigation.navigate('ToolDetails', { toolId: item.id })} />
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text, fontSize: fontSizes.xl }]}>Explore tools</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
          Find what you need from neighbours nearby
        </Text>

        <View style={[styles.searchBar, { backgroundColor: colors.card, borderRadius: borderRadius.md, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={18} color={colors.mutedText} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search tools or neighbourhood..."
            placeholderTextColor={colors.mutedText}
            style={[styles.searchInput, { color: colors.text, fontSize: fontSizes.md }]}
          />
          {search ? (
            <TouchableOpacity onPress={() => { setSearch(''); showToast('info', 'Search cleared', 'Showing all neighbourhood tools.'); }}>
              <Ionicons name="close-circle" size={18} color={colors.mutedText} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.chips}>
          <CategoryChips categories={CATEGORIES} selected={category} onSelect={setCategory} />
        </View>

        <TouchableOpacity
          onPress={() => {
            const next = !onlyAvailable;
            setOnlyAvailable(next);
            showToast('success', next ? 'Available tools only' : 'Showing all tools', next ? 'Unavailable listings hidden.' : 'Availability filter cleared.');
          }}
          style={styles.availableRow}
        >
          <Ionicons
            name={onlyAvailable ? 'checkbox' : 'checkbox-outline'}
            size={18}
            color={colors.primaryGreen}
          />
          <Text style={[styles.availableText, { color: colors.text, fontSize: fontSizes.sm }]}>
            Available only
          </Text>
          <Text style={[styles.count, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
            {filtered.length} result{filtered.length === 1 ? '' : 's'}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          loading ? (
            <Text style={[styles.loadingText, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
              Loading neighbourhood tools...
            </Text>
          ) : (
            <EmptyState
              emoji="🔎"
              title="No tools match your filters"
              message="Try clearing your search or listing a tool yourself."
            />
          )
        }
      />

      <TouchableOpacity
        onPress={() => navigation.navigate('Add Tool')}
        style={[styles.fab, { backgroundColor: colors.primaryGreen, borderRadius: borderRadius.pill }, shadows.fab]}
        accessibilityLabel="List a tool"
      >
        <Ionicons name="add" size={30} color={colors.white} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 14 },
  title: { fontWeight: '800' },
  subtitle: { marginTop: 2, marginBottom: 16 },
  searchBar: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, paddingHorizontal: 14, height: 46, gap: 10 },
  searchInput: { flex: 1 },
  chips: { marginTop: 14, marginBottom: 10 },
  availableRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  availableText: { fontWeight: '600' },
  count: { marginLeft: 'auto' },
  list: { paddingHorizontal: 20, paddingBottom: 100 },
  loadingText: { textAlign: 'center', marginTop: 40 },
  fab: { position: 'absolute', right: 20, bottom: 20, width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
});
