import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Button, EmojiTile, Header, InfoBanner, Input, Screen } from '../../components';
import { DEMO } from '../../data/people';
import { colors, layout } from '../../theme';
import { isValidPhone } from '../../utils/format';

export default function CustomerLogin() {
  const nav = useNavigation<any>();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = () => {
    if (!isValidPhone(phone)) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    setError('');
    setLoading(true);
    // TODO: await request(ENDPOINTS.customerSendOtp, { method: 'POST', body: { phone } })
    setTimeout(() => {
      setLoading(false);
      nav.navigate('Otp', { phone });
    }, 600);
  };

  return (
    <Screen bg={colors.white} edges={['top', 'bottom']}>
      <Header back transparent />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <EmojiTile emoji="📱" size={72} bg={colors.primaryLight} rounded={36} />
          <AppText variant="h1" style={styles.title}>
            Enter your mobile number
          </AppText>
          <AppText color={colors.textSecondary} style={styles.sub}>
            We'll send you a 4-digit code to verify it.
          </AppText>
          <Input
            prefix="🇮🇳 +91"
            placeholder="98765 43210"
            keyboardType="number-pad"
            maxLength={10}
            value={phone}
            onChangeText={t => {
              setPhone(t.replace(/\D/g, ''));
              if (error) setError('');
            }}
            error={error}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <InfoBanner text={`Demo mode: any valid number works, OTP is ${DEMO.otp}`} />
        </ScrollView>
        <View style={styles.footer}>
          <Button title="Get OTP" size="lg" onPress={submit} loading={loading} disabled={phone.length !== 10} />
          <AppText variant="small" color={colors.muted} align="center" style={styles.terms}>
            By continuing you agree to AnniGo's Terms of Service & Privacy Policy
          </AppText>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { paddingHorizontal: layout.hPad + 4, paddingTop: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  title: { marginTop: 20 },
  sub: { marginTop: 6, marginBottom: 24 },
  footer: { padding: layout.hPad, maxWidth: 560, width: '100%', alignSelf: 'center' },
  terms: { marginTop: 10 },
});
