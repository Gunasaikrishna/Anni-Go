import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText, Button, Chip, EmptyState, Header, Icon, Input, Row, Screen, Sheet,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { addAddress, selectAddress } from '../../store/slices/authSlice';
import { colors, layout, radius, shadow } from '../../theme';
import { Address } from '../../types';

const LABELS = [
  { key: 'Home', icon: 'home-outline' },
  { key: 'Work', icon: 'briefcase-outline' },
  { key: 'Other', icon: 'map-marker-outline' },
];
const ICON: Record<string, string> = { Home: 'home', Work: 'briefcase' };

type Form = { label: string; line: string; area: string; city: string; pincode: string };
const EMPTY: Form = { label: 'Home', line: '', area: '', city: 'Hyderabad', pincode: '' };

export default function Addresses() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const addresses = useAppSelector(s => s.auth.user?.addresses ?? EMPTY_LIST);
  const selectedId = useAppSelector(s => s.auth.selectedAddressId);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Form>>({});

  const set = (k: keyof Form) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  const save = () => {
    const e: Partial<Form> = {};
    if (form.line.trim().length < 5) e.line = 'Enter house / flat no. and street';
    if (form.area.trim().length < 3) e.area = 'Enter area / locality';
    if (form.city.trim().length < 2) e.city = 'Enter city';
    if (!/^\d{6}$/.test(form.pincode)) e.pincode = 'Enter a valid 6-digit pincode';
    setErrors(e);
    if (Object.keys(e).length) return;
    const a: Address = {
      id: 'a' + Date.now(),
      label: form.label,
      line: form.line.trim(),
      area: form.area.trim(),
      city: form.city.trim(),
      pincode: form.pincode,
    };
    dispatch(addAddress(a));
    setAdding(false);
    setForm(EMPTY);
  };

  const choose = (id: string) => {
    dispatch(selectAddress(id));
    nav.goBack();
  };

  return (
    <Screen>
      <Header title="Delivery address" subtitle="Choose where we should deliver" />
      <FlatList
        data={addresses}
        keyExtractor={a => a.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Pressable style={styles.addNew} onPress={() => setAdding(true)}>
            <Icon name="plus" size={22} color={colors.primary} />
            <AppText variant="title" color={colors.primary} style={styles.ml10}>
              Add new address
            </AppText>
          </Pressable>
        }
        ListEmptyComponent={<EmptyState emoji="📍" title="No saved addresses" message="Add your first delivery address." />}
        renderItem={({ item }) => {
          const active = item.id === selectedId;
          return (
            <Pressable onPress={() => choose(item.id)} style={[styles.card, active && styles.cardActive]} android_ripple={{ color: colors.primaryLight }}>
              <View style={[styles.icon, active && styles.iconActive]}>
                <Icon name={ICON[item.label] ?? 'map-marker'} size={20} color={active ? colors.white : colors.primary} />
              </View>
              <View style={styles.body}>
                <AppText variant="title">{item.label}</AppText>
                <AppText variant="caption" color={colors.textSecondary} numberOfLines={2}>
                  {item.line}, {item.area}, {item.city} - {item.pincode}
                </AppText>
              </View>
              <Icon name={active ? 'check-circle' : 'circle-outline'} size={24} color={active ? colors.primary : colors.border} />
            </Pressable>
          );
        }}
      />

      <Sheet visible={adding} onClose={() => setAdding(false)} title="Add address">
        <View style={{ paddingBottom: insets.bottom ? 0 : 4 }}>
          <Row style={styles.labels}>
            {LABELS.map(l => (
              <Chip key={l.key} label={l.key} icon={l.icon} active={form.label === l.key} onPress={() => set('label')(l.key)} />
            ))}
          </Row>
          <Input label="House / Flat / Street" icon="home-city-outline" value={form.line} onChangeText={set('line')} error={errors.line} />
          <Input label="Area / Locality" icon="map-marker-outline" value={form.area} onChangeText={set('area')} error={errors.area} />
          <Row style={styles.twoCol} center={false}>
            <Input label="City" value={form.city} onChangeText={set('city')} error={errors.city} containerStyle={styles.flex} />
            <Input
              label="Pincode"
              value={form.pincode}
              onChangeText={t => set('pincode')(t.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              error={errors.pincode}
              containerStyle={styles.flex}
            />
          </Row>
          <Button title="Save address" icon="content-save-outline" onPress={save} />
        </View>
      </Sheet>
    </Screen>
  );
}

const EMPTY_LIST: Address[] = [];

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ml10: { marginLeft: 10 },
  list: { padding: layout.hPad, paddingBottom: 30 },
  addNew: {
    flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: radius.lg, borderWidth: 1.5,
    borderStyle: 'dashed', borderColor: colors.primary, backgroundColor: colors.primarySoft, marginBottom: 16,
  },
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.lg, padding: 14,
    marginBottom: 12, borderWidth: 1.5, borderColor: 'transparent', ...shadow(2), overflow: 'hidden',
  },
  cardActive: { borderColor: colors.primary },
  icon: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  iconActive: { backgroundColor: colors.primary },
  body: { flex: 1, marginHorizontal: 12 },
  labels: { marginBottom: 14 },
  twoCol: { gap: 12 },
});
