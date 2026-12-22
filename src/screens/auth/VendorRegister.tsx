import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Chip, InfoBanner, Input } from '../../components';
import { CATEGORY_META } from '../../data/catalog';
import { useAppDispatch } from '../../store';
import { maskPhone } from '../../store/actions';
import { registerVendor } from '../../store/slices/partnersSlice';
import { Category } from '../../types';
import { isValidPhone } from '../../utils/format';
import RegisterSuccess from './RegisterSuccess';
import RegisterWizard, { FieldLabel } from './RegisterWizard';

const AREAS = ['Madhapur', 'Kondapur', 'Hitech City', 'Gachibowli', 'Ameerpet', 'Kukatpally', 'Banjara Hills', 'Jubilee Hills'];
const CAT_EMOJI: Record<Category, string> = { food: '🍽️', grocery: '🛒', fashion: '🛍️' };
const CAT_BG: Record<Category, string> = { food: '#FDE8D7', grocery: '#DFF3E6', fashion: '#FBE4EF' };

export default function VendorRegister() {
  const nav = useNavigation<any>();
  const dispatch = useAppDispatch();
  const [f, setF] = useState({
    business: '', category: 'food' as Category, area: '', address: '', owner: '', phone: '',
    gstin: '', fssai: '', pan: '', account: '', ifsc: '', password: '', confirm: '',
  });
  const [done, setDone] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF(p => ({ ...p, [k]: v }));

  if (done) {
    return <RegisterSuccess idLabel="Your Vendor ID" id={done} password={f.password} onLogin={() => nav.replace('PartnerLogin', { role: 'vendor' })} />;
  }

  const submit = () => {
    setSubmitting(true);
    // TODO: multipart POST ENDPOINTS.vendorRegister with documents; server returns vendorId
    setTimeout(() => {
      const id = 'VEN' + String(Math.floor(2000 + Math.random() * 7000));
      const storeId = 'st' + Date.now();
      dispatch(
        registerVendor({
          vendor: {
            id, storeId, businessName: f.business.trim(), ownerName: f.owner.trim(), phoneMasked: maskPhone(f.phone),
            category: f.category, area: f.area, gstin: f.gstin || undefined, fssai: f.fssai || undefined,
            status: 'pending', joinedAt: Date.now(), demoPassword: f.password,
            bankMasked: 'XXXX' + f.account.slice(-4),
          },
          store: {
            id: storeId, vendorId: id, name: f.business.trim(), category: f.category,
            tags: [CATEGORY_META[f.category].label], rating: 0, ratingCount: 0, etaMins: 30, distanceKm: 2,
            area: f.area, address: f.address.trim(), emoji: CAT_EMOJI[f.category], color: CAT_BG[f.category], isOpen: false,
          },
        }),
      );
      setSubmitting(false);
      setDone(id);
    }, 800);
  };

  return (
    <RegisterWizard
      title="Register your store"
      submitting={submitting}
      onSubmit={submit}
      steps={[
        {
          title: 'Business details',
          subtitle: 'Tell customers who you are and where to find you.',
          validate: () =>
            f.business.trim().length < 3 ? 'Enter your business name'
            : !f.area ? 'Select your area'
            : f.address.trim().length < 8 ? 'Enter the full store address' : null,
          render: () => (
            <View>
              <Input label="Store / restaurant name" icon="storefront-outline" placeholder="e.g. Spice Route Biryani" value={f.business} onChangeText={set('business')} />
              <FieldLabel>What do you sell?</FieldLabel>
              <View style={styles.chips}>
                {(Object.keys(CATEGORY_META) as Category[]).map(c => (
                  <Chip key={c} label={CATEGORY_META[c].label} emoji={CATEGORY_META[c].emoji} active={f.category === c} onPress={() => set('category')(c)} />
                ))}
              </View>
              <FieldLabel>Area</FieldLabel>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.areaRow}>
                {AREAS.map(a => (
                  <Chip key={a} label={a} active={f.area === a} onPress={() => set('area')(a)} />
                ))}
              </ScrollView>
              <Input label="Full address" icon="map-marker-outline" placeholder="Shop no, street, landmark" value={f.address} onChangeText={set('address')} multiline />
            </View>
          ),
        },
        {
          title: 'Owner & documents',
          subtitle: 'Needed for verification and tax invoices.',
          validate: () =>
            f.owner.trim().length < 3 ? 'Enter owner name'
            : !isValidPhone(f.phone) ? 'Enter a valid 10-digit mobile number'
            : f.category === 'food' && f.fssai.length !== 14 ? 'FSSAI licence must be 14 digits'
            : f.pan.length !== 10 ? 'PAN must be 10 characters' : null,
          render: () => (
            <View>
              <Input label="Owner name" icon="account-outline" value={f.owner} onChangeText={set('owner')} />
              <Input label="Mobile number" prefix="+91" keyboardType="number-pad" maxLength={10} value={f.phone} onChangeText={t => set('phone')(t.replace(/\D/g, ''))} hint="Kept private — customers and riders never see it" />
              <Input label="PAN" icon="card-account-details-outline" autoCapitalize="characters" maxLength={10} value={f.pan} onChangeText={t => set('pan')(t.toUpperCase())} />
              <Input label="GSTIN (optional)" icon="file-document-outline" autoCapitalize="characters" maxLength={15} value={f.gstin} onChangeText={t => set('gstin')(t.toUpperCase())} />
              {f.category === 'food' ? (
                <Input label="FSSAI licence number" icon="food-outline" keyboardType="number-pad" maxLength={14} value={f.fssai} onChangeText={t => set('fssai')(t.replace(/\D/g, ''))} />
              ) : null}
              <InfoBanner text="Document photo uploads (licence, shop photo) will be enabled with the backend." />
            </View>
          ),
        },
        {
          title: 'Bank & login',
          subtitle: 'Weekly payouts go to this account.',
          validate: () =>
            f.account.length < 9 ? 'Enter a valid account number'
            : !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(f.ifsc) ? 'Enter a valid IFSC (e.g. HDFC0001234)'
            : f.password.length < 6 ? 'Password must be at least 6 characters'
            : f.password !== f.confirm ? 'Passwords do not match' : null,
          render: () => (
            <View>
              <Input label="Bank account number" icon="bank-outline" keyboardType="number-pad" maxLength={18} value={f.account} onChangeText={t => set('account')(t.replace(/\D/g, ''))} />
              <Input label="IFSC code" icon="bank-transfer" autoCapitalize="characters" maxLength={11} value={f.ifsc} onChangeText={t => set('ifsc')(t.toUpperCase())} />
              <Input label="Create password" icon="lock-outline" secureToggle value={f.password} onChangeText={set('password')} />
              <Input label="Confirm password" icon="lock-check-outline" secureToggle value={f.confirm} onChangeText={set('confirm')} />
            </View>
          ),
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16, rowGap: 8 },
  areaRow: { marginBottom: 16, flexGrow: 0 },
});
