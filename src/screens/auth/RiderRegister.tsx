import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Card, Chip, Icon, InfoBanner, Input, Row } from '../../components';
import { useAppDispatch } from '../../store';
import { maskPhone } from '../../store/actions';
import { registerRider } from '../../store/slices/partnersSlice';
import { colors } from '../../theme';
import { Rider } from '../../types';
import { isValidPhone } from '../../utils/format';
import RegisterSuccess from './RegisterSuccess';
import RegisterWizard, { FieldLabel } from './RegisterWizard';

const AREAS = ['Madhapur', 'Kondapur', 'Hitech City', 'Gachibowli', 'Ameerpet', 'Kukatpally'];
const VEHICLES: { key: Rider['vehicle']; emoji: string }[] = [
  { key: 'Bike', emoji: '🏍️' },
  { key: 'Scooter', emoji: '🛵' },
  { key: 'EV', emoji: '⚡' },
  { key: 'Cycle', emoji: '🚲' },
];

export default function RiderRegister() {
  const nav = useNavigation<any>();
  const dispatch = useAppDispatch();
  const [f, setF] = useState({
    name: '', phone: '', area: '', vehicle: 'Bike' as Rider['vehicle'], vehicleNo: '', dl: '',
    aadhaar: '', upi: '', password: '', confirm: '',
  });
  const [done, setDone] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF(p => ({ ...p, [k]: v }));

  if (done) {
    return <RegisterSuccess idLabel="Your Rider ID" id={done} password={f.password} onLogin={() => nav.replace('PartnerLogin', { role: 'rider' })} />;
  }

  const submit = () => {
    setSubmitting(true);
    // TODO: multipart POST ENDPOINTS.riderRegister (DL, RC, Aadhaar photos, selfie)
    setTimeout(() => {
      const id = 'RID' + String(Math.floor(3000 + Math.random() * 6000));
      dispatch(
        registerRider({
          id, name: f.name.trim(), phoneMasked: maskPhone(f.phone), vehicle: f.vehicle,
          vehicleNo: f.vehicle === 'Cycle' ? '—' : f.vehicleNo, rating: 5, online: false,
          distanceKm: 1.5 + Math.random() * 2, area: f.area, avatarColor: '#0891B2', totalDeliveries: 0,
          joinedAt: Date.now(), status: 'pending', demoPassword: f.password, dlNumber: f.dl, upi: f.upi,
        }),
      );
      setSubmitting(false);
      setDone(id);
    }, 800);
  };

  return (
    <RegisterWizard
      title="Become a delivery partner"
      submitting={submitting}
      onSubmit={submit}
      steps={[
        {
          title: 'Personal details',
          subtitle: 'Earn up to ₹30,000/month with flexible hours.',
          validate: () =>
            f.name.trim().length < 3 ? 'Enter your full name'
            : !isValidPhone(f.phone) ? 'Enter a valid 10-digit mobile number'
            : !f.area ? 'Choose your preferred delivery area' : null,
          render: () => (
            <View>
              <Card style={styles.perks}>
                {[
                  ['cash-multiple', 'Weekly payouts to bank / UPI'],
                  ['clock-outline', 'Go online whenever you want'],
                  ['shield-check-outline', 'Accident insurance cover'],
                ].map(([i, t]) => (
                  <Row key={t} style={styles.perk}>
                    <Icon name={i} size={18} color={colors.primary} />
                    <AppText variant="caption" style={styles.perkText}>
                      {t}
                    </AppText>
                  </Row>
                ))}
              </Card>
              <Input label="Full name (as on Aadhaar)" icon="account-outline" value={f.name} onChangeText={set('name')} />
              <Input label="Mobile number" prefix="+91" keyboardType="number-pad" maxLength={10} value={f.phone} onChangeText={t => set('phone')(t.replace(/\D/g, ''))} hint="Customers never see your number — calls are in-app" />
              <FieldLabel>Preferred area</FieldLabel>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row}>
                {AREAS.map(a => (
                  <Chip key={a} label={a} active={f.area === a} onPress={() => set('area')(a)} />
                ))}
              </ScrollView>
            </View>
          ),
        },
        {
          title: 'Vehicle & licence',
          subtitle: 'We verify these documents before your first delivery.',
          validate: () =>
            f.vehicle !== 'Cycle' && f.vehicleNo.trim().length < 6 ? 'Enter your vehicle number'
            : f.vehicle !== 'Cycle' && f.dl.trim().length < 10 ? 'Enter a valid driving licence number' : null,
          render: () => (
            <View>
              <FieldLabel>Vehicle type</FieldLabel>
              <View style={styles.chips}>
                {VEHICLES.map(v => (
                  <Chip key={v.key} label={v.key} emoji={v.emoji} active={f.vehicle === v.key} onPress={() => set('vehicle')(v.key)} />
                ))}
              </View>
              {f.vehicle !== 'Cycle' ? (
                <>
                  <Input label="Vehicle number" icon="card-text-outline" placeholder="TS09 AB 1234" autoCapitalize="characters" value={f.vehicleNo} onChangeText={t => set('vehicleNo')(t.toUpperCase())} />
                  <Input label="Driving licence number" icon="card-account-details-outline" autoCapitalize="characters" value={f.dl} onChangeText={t => set('dl')(t.toUpperCase())} />
                </>
              ) : (
                <InfoBanner text="No licence needed for cycle deliveries. You'll get short-distance orders." />
              )}
            </View>
          ),
        },
        {
          title: 'KYC, payouts & login',
          subtitle: 'Earnings are paid weekly to this UPI ID.',
          validate: () =>
            f.aadhaar.length !== 4 ? 'Enter the last 4 digits of Aadhaar'
            : !/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(f.upi) ? 'Enter a valid UPI ID (e.g. name@okaxis)'
            : f.password.length < 6 ? 'Password must be at least 6 characters'
            : f.password !== f.confirm ? 'Passwords do not match' : null,
          render: () => (
            <View>
              <Input label="Aadhaar (last 4 digits)" icon="fingerprint" keyboardType="number-pad" maxLength={4} value={f.aadhaar} onChangeText={t => set('aadhaar')(t.replace(/\D/g, ''))} />
              <Input label="UPI ID for payouts" icon="at" autoCapitalize="none" placeholder="yourname@okaxis" value={f.upi} onChangeText={set('upi')} />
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
  row: { marginBottom: 16, flexGrow: 0 },
  perks: { marginBottom: 18, backgroundColor: colors.primarySoft },
  perk: { marginVertical: 4 },
  perkText: { marginLeft: 10 },
});
