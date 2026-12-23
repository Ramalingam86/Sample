import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTools } from '../../context/ToolsContext';
import { useTheme } from '../../context/ThemeContext';
import { CATEGORIES, CONDITIONS } from '../../utils/sampleTools';
import { validateTool, isFormValid } from '../../utils/validation';
import { formatShortDate } from '../../utils/dateUtils';
import AppTextInput from '../../components/AppTextInput';
import AppButton from '../../components/AppButton';
import CategoryChips from '../../components/CategoryChips';
import PhotoPicker from '../../components/PhotoPicker';
import DateField from '../../components/DateField';
import { confirmAction, showError, showSuccess, showToast } from '../../utils/feedback';

const INITIAL_FORM = {
  name: '',
  category: '',
  description: '',
  condition: 'Good',
  dailyPrice: '',
  weekendPrice: '',
  deposit: '',
  location: '',
};

export default function AddToolScreen({ navigation, route }) {
  const { colors, spacing, borderRadius, fontSizes, shadows } = useTheme();
  const { user } = useAuth();
  const { addTool, updateTool, getToolById } = useTools();
  const editingTool = route?.params?.toolId ? getToolById(route.params.toolId) : null;

  const [form, setForm] = useState(() => editingTool ? {
    name: editingTool.name,
    category: editingTool.category,
    description: editingTool.description,
    condition: editingTool.condition || 'Good',
    dailyPrice: String(editingTool.dailyPrice ?? ''),
    weekendPrice: String(editingTool.weekendPrice ?? ''),
    deposit: String(editingTool.deposit ?? ''),
    location: editingTool.location || '',
  } : INITIAL_FORM);
  const [touched, setTouched] = useState({});
  const [photos, setPhotos] = useState(() => {
    if (!editingTool) return [];
    const img = editingTool.image;
    return editingTool.photos?.length ? editingTool.photos : (typeof img === 'string' && (img.startsWith('file:') || img.startsWith('http') || img.startsWith('data:')) ? [img] : []);
  });
  const [availableDates, setAvailableDates] = useState(() => editingTool?.availableDates || []);
  const [available, setAvailable] = useState(editingTool ? editingTool.available !== false : true);
  const [pickedDate, setPickedDate] = useState(null);
  const [saving, setSaving] = useState(false);

  const errors = useMemo(() => validateTool(form), [form]);
  const valid = isFormValid(errors);

  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  function addAvailableDate(dateStr) {
    if (!dateStr) return;
    setAvailableDates((prev) => (prev.includes(dateStr) ? prev : [...prev, dateStr].sort()));
    setPickedDate(dateStr);
    showToast('success', 'Available date added', `${formatShortDate(dateStr)} added to your listing.`);
  }

  function handleCancel() {
    confirmAction({
      title: 'Discard tool?',
      message: 'Your unsaved changes will be lost.',
      confirmLabel: 'Discard',
      onConfirm: () => {
        navigation.goBack();
        showToast('info', 'Changes discarded', 'No listing was saved.');
      },
    });
  }

  async function handleSave() {
    console.log('[ToolShare] Add tool values:', form, { photos, availableDates, available });
    setTouched({ name: true, category: true, description: true, dailyPrice: true, weekendPrice: true, deposit: true });
    if (!valid) {
      showError('Check your listing', 'Please complete all required fields with valid amounts.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        location: form.location.trim() || user?.location || 'Neighbourhood',
        condition: form.condition,
        dailyPrice: Number(form.dailyPrice),
        weekendPrice: form.weekendPrice === '' ? Number(form.dailyPrice) : Number(form.weekendPrice),
        deposit: Number(form.deposit),
        available,
        availableDates,
        image: photos[0] || '🧰',
        photos,
      };
      const result = editingTool
        ? updateTool(editingTool.id, payload)
        : addTool(payload);
      if (!result.ok) {
        showError('Could not save tool', result.error || 'Please try again.');
        return;
      }
      showSuccess(
        editingTool ? 'Listing updated!' : 'Tool listed!',
        editingTool ? 'Your tool listing was updated.' : 'Your tool is now visible to neighbours.',
        [{ text: 'OK', onPress: () => navigation.navigate('Explore') }],
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: colors.text, fontSize: fontSizes.xl }]}>
            {editingTool ? 'Edit tool listing' : 'List a tool'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedText, fontSize: fontSizes.sm }]}>
            Share what you own and help a neighbour save money.
          </Text>

          <PhotoPicker label="Tool photos" photos={photos} onPhotosChange={setPhotos} max={3} />

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <AppTextInput
              label="Tool Name *"
              value={form.name}
              onChangeText={(v) => update('name', v)}
              placeholder="e.g. Cordless Drill"
              autoCapitalize="sentences"
              error={touched.name ? errors.name : null}
            />

            <Text style={[styles.fieldLabel, { color: colors.text, fontSize: fontSizes.sm }]}>Category *</Text>
            <CategoryChips
              categories={CATEGORIES}
              selected={form.category}
              onSelect={(c) => update('category', c || '')}
              horizontal={false}
            />
            {touched.category && errors.category ? (
              <Text style={[styles.error, { color: colors.dangerRed, fontSize: fontSizes.xs }]}>{errors.category}</Text>
            ) : null}

            <View style={{ height: spacing.md }} />
            <AppTextInput
              label="Description *"
              value={form.description}
              onChangeText={(v) => update('description', v)}
              placeholder="What is it good for? Include size, accessories and condition details."
              multiline
              numberOfLines={4}
              autoCapitalize="sentences"
              error={touched.description ? errors.description : null}
            />

            <Text style={[styles.fieldLabel, { color: colors.text, fontSize: fontSizes.sm }]}>Condition</Text>
            <View style={styles.conditionRow}>
              {CONDITIONS.map((condition) => {
                const active = form.condition === condition;
                return (
                  <TouchableOpacity
                    key={condition}
                    onPress={() => {
                      update('condition', condition);
                      showToast('info', `Condition: ${condition}`, 'Tool condition updated.');
                    }}
                    style={[
                      styles.conditionChip,
                      {
                        backgroundColor: active ? colors.primaryGreen : colors.card,
                        borderColor: active ? colors.primaryGreen : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.conditionText, { color: active ? colors.white : colors.mutedText, fontSize: fontSizes.xs }]}>
                      {condition}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.priceRow}>
              <AppTextInput
                label="Daily Rental Price ($) *"
                value={form.dailyPrice}
                onChangeText={(v) => update('dailyPrice', v.replace(/[^0-9.]/g, ''))}
                placeholder="8"
                keyboardType="decimal-pad"
                style={styles.halfInput}
                error={touched.dailyPrice ? errors.dailyPrice : null}
              />
              <AppTextInput
                label="Weekend Price ($)"
                value={form.weekendPrice}
                onChangeText={(v) => update('weekendPrice', v.replace(/[^0-9.]/g, ''))}
                placeholder="20"
                keyboardType="decimal-pad"
                style={styles.halfInput}
                error={touched.weekendPrice ? errors.weekendPrice : null}
              />
            </View>

            <AppTextInput
              label="Refundable Deposit ($) *"
              value={form.deposit}
              onChangeText={(v) => update('deposit', v.replace(/[^0-9.]/g, ''))}
              placeholder="40"
              keyboardType="decimal-pad"
              leftIcon="shield-checkmark-outline"
              error={touched.deposit ? errors.deposit : null}
            />

            <AppTextInput
              label="Neighbourhood / Street"
              value={form.location}
              onChangeText={(v) => update('location', v)}
              placeholder={user?.location || 'Maple Street'}
              autoCapitalize="words"
              leftIcon="location-outline"
            />

            <TouchableOpacity
              onPress={() => {
                const next = !available;
                setAvailable(next);
                showToast('success', next ? 'Available to borrow' : 'Marked unavailable', 'Listing availability updated.');
              }}
              style={[styles.toggleRow, { borderColor: colors.border }]}
            >
              <Ionicons
                name={available ? 'checkbox' : 'checkbox-outline'}
                size={20}
                color={colors.primaryGreen}
              />
              <Text style={[styles.toggleText, { color: colors.text, fontSize: fontSizes.sm }]}>
                Available to borrow now
              </Text>
            </TouchableOpacity>

            <DateField
              label="Select available dates"
              value={pickedDate}
              onChange={addAvailableDate}
              minimumDate={new Date()}
            />
            {availableDates.length ? (
              <View style={styles.datesWrap}>
                {availableDates.map((date) => (
                  <TouchableOpacity
                    key={date}
                    onPress={() => {
                      setAvailableDates((prev) => prev.filter((d) => d !== date));
                      showToast('info', 'Available date removed', `${formatShortDate(date)} removed from your listing.`);
                    }}
                    style={[styles.dateChip, { backgroundColor: colors.secondaryGreen }]}
                  >
                    <Text style={[styles.dateChipText, { color: colors.primaryGreen, fontSize: fontSizes.xs }]}>
                      {formatShortDate(date)} ✕
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <Text style={[styles.hint, { color: colors.mutedText, fontSize: fontSizes.xs }]}>
                No specific dates selected — neighbours can request any open day.
              </Text>
            )}
          </View>

          <View style={styles.actions}>
            <AppButton title={editingTool ? 'Save Changes' : 'Save Tool'} onPress={handleSave} loading={saving} />
            <View style={{ height: spacing.sm }} />
            <AppButton title="Cancel" variant="outline" onPress={handleCancel} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 40 },
  title: { fontWeight: '800' },
  subtitle: { marginTop: 4, marginBottom: 18 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, marginTop: 6 },
  fieldLabel: { fontWeight: '600', marginBottom: 8 },
  error: { marginTop: 5 },
  conditionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  conditionChip: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  conditionText: { fontWeight: '600' },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  halfInput: { flex: 1 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 14, gap: 10 },
  toggleText: { fontWeight: '600' },
  datesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  dateChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  dateChipText: { fontWeight: '600' },
  hint: { marginBottom: 6 },
  actions: { marginTop: 20 },
});
