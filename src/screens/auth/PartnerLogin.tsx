import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Button, EmojiTile, Header, InfoBanner, Input, Screen } from '../../components';
import { DEMO } from '../../data/people';
import { useAppDispatch, useAppSelector } from '../../store';
import { loginSuccess } from '../../store/slices/authSlice';
import { colors, layout } from '../../theme';

type Role = 'vendor' | 'rider' | 'admin';

const META: Record<Role, { title: string; sub: string; emoji: string; idLabel: string; idPh: string; demo: string; register?: string }> = {
  vendor: {
    title: 'Store partner login', sub: 'Manage orders, menu and earnings', emoji: '🏪',
    idLabel: 'Vendor ID', idPh: 'e.g. VEN1001', register: 'VendorRegister',
    demo: `Demo: ${DEMO.vendorIds.join(', ')} · password ${DEMO.vendorPassword}`,
  },
  rider: {
    title: 'Delivery partner login', sub: 'Go online, accept orders, get paid weekly', emoji: '🛵',
    idLabel: 'Rider ID', idPh: 'e.g. RID2001', register: 'RiderRegister',
    demo: `Demo: ${DEMO.riderId} · password ${DEMO.riderPassword}`,
  },
  admin: {
    title: 'Admin login', sub: 'AnniGo business console', emoji: '🛡️',
    idLabel: 'Username', idPh: 'admin',
    demo: `Demo: ${DEMO.admin.username} / ${DEMO.admin.password}`,
  },
};

export default function PartnerLogin() {
  const nav = useNavigation<any>();
  const { role } = (useRoute().params ?? { role: 'vendor' }) as { role: Role };
  const m = META[role];
  const dispatch = useAppDispatch();
  const vendors = useAppSelector(s => s.partners.vendors);
  const riders = useAppSelector(s => s.partners.riders);
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const login = () => {
    setError('');
    const uid = id.trim().toUpperCase();
    setLoading(true);
    // TODO: replace with request(ENDPOINTS.vendorLogin | riderLogin | adminLogin)
    setTimeout(() => {
      setLoading(false);
      if (role === 'admin') {
        if (id.trim().toLowerCase() === DEMO.admin.username && password === DEMO.admin.password) {
          dispatch(loginSuccess({ token: 'demo-admin', user: { id: 'ADMIN', name: 'AnniGo Admin', role: 'admin' } }));
        } else setError('Invalid username or password');
        return;
      }
      if (role === 'vendor') {
        const v = vendors.find(x => x.id === uid);
        if (!v || password !== (v.demoPassword ?? DEMO.vendorPassword)) return setError('Invalid Vendor ID or password');
        if (v.status === 'pending')
          return Alert.alert('Under review', 'Your store is being verified by AnniGo. You can log in once it is approved (usually within 24 hours).');
        if (v.status === 'blocked') return Alert.alert('Account blocked', 'Please contact AnniGo support.');
        dispatch(loginSuccess({
          token: 'demo-vendor',
          user: { id: v.id, name: v.ownerName, role: 'vendor', storeId: v.storeId, phone: v.phoneMasked },
        }));
        return;
      }
      const r = riders.find(x => x.id === uid);
      if (!r || password !== (r.demoPassword ?? DEMO.riderPassword)) return setError('Invalid Rider ID or password');
      if (r.status === 'pending')
        return Alert.alert('Verification pending', 'Your documents are being verified. We will notify you once you are approved.');
      if (r.status === 'blocked') return Alert.alert('Account blocked', 'Please contact AnniGo support.');
      dispatch(loginSuccess({ token: 'demo-rider', user: { id: r.id, name: r.name, role: 'rider', phone: r.phoneMasked } }));
    }, 600);
  };

  return (
    <Screen bg={colors.white} edges={['top', 'bottom']}>
      <Header back transparent />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <EmojiTile emoji={m.emoji} size={72} rounded={36} bg={role === 'vendor' ? colors.accentLight : colors.primaryLight} />
          <AppText variant="h1" style={styles.title}>
            {m.title}
          </AppText>
          <AppText color={colors.textSecondary} style={styles.sub}>
            {m.sub}
          </AppText>
          <Input
            label={m.idLabel}
            icon="badge-account-horizontal-outline"
            placeholder={m.idPh}
            autoCapitalize={role === 'admin' ? 'none' : 'characters'}
            autoCorrect={false}
            value={id}
            onChangeText={t => {
              setId(t);
              setError('');
            }}
          />
          <Input
            label="Password"
            icon="lock-outline"
            placeholder="••••••"
            secureToggle
            value={password}
            onChangeText={t => {
              setPassword(t);
              setError('');
            }}
            error={error}
            onSubmitEditing={login}
          />
          <InfoBanner text={m.demo} icon="key-outline" />
          {m.register ? (
            <Pressable onPress={() => nav.navigate(m.register)} style={styles.reg} hitSlop={8}>
              <AppText variant="caption" color={colors.textSecondary}>
                Don't have an account?{' '}
                <AppText variant="caption" weight="semibold" color={colors.primary}>
                  Register now
                </AppText>
              </AppText>
            </Pressable>
          ) : null}
        </ScrollView>
        <View style={styles.footer}>
          <Button title="Login" size="lg" onPress={login} loading={loading} disabled={!id.trim() || !password} />
          <AppText variant="small" color={colors.muted} align="center" style={styles.note}>
            You stay logged in on this device until you log out.
          </AppText>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { paddingHorizontal: layout.hPad + 4, paddingTop: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  title: { marginTop: 18 },
  sub: { marginTop: 4, marginBottom: 24 },
  reg: { alignSelf: 'center', marginTop: 20 },
  footer: { padding: layout.hPad, maxWidth: 560, width: '100%', alignSelf: 'center' },
  note: { marginTop: 10 },
});
