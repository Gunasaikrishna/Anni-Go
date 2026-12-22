import { useRoute } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View,
} from 'react-native';
import { AppText, Button, Header, InfoBanner, Input, Screen } from '../../components';
import { DEMO, DEMO_ADDRESSES } from '../../data/people';
import { useAppDispatch } from '../../store';
import { loginSuccess } from '../../store/slices/authSlice';
import { colors, fonts, layout, ms, radius } from '../../theme';

const LEN = 4;

export default function Otp() {
  const { phone } = (useRoute().params ?? {}) as { phone: string };
  const dispatch = useAppDispatch();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [timer, setTimer] = useState(30);
  const [step, setStep] = useState<'otp' | 'name'>('otp');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setTimeout(() => setTimer(x => x - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  const verify = (code = otp) => {
    if (code.length !== LEN) return;
    setLoading(true);
    // TODO: const { token, user } = await request(ENDPOINTS.customerVerifyOtp, {...})
    setTimeout(() => {
      setLoading(false);
      if (code !== DEMO.otp) {
        setError('Incorrect code, please try again');
        setOtp('');
        return;
      }
      setStep('name');
    }, 500);
  };

  const finish = () => {
    dispatch(
      loginSuccess({
        token: 'demo-customer-token',
        user: {
          // the demo customer id owns the sample order history
          id: 'CUS9001',
          name: name.trim() || 'AnniGo Customer',
          phone,
          role: 'customer',
          addresses: DEMO_ADDRESSES,
        },
      }),
    );
  };

  if (step === 'name') {
    return (
      <Screen bg={colors.white} edges={['top', 'bottom']}>
        <Header back={false} transparent />
        <KeyboardAvoidingView style={styles.flex} behavior="padding">
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <AppText style={styles.wave}>👋</AppText>
            <AppText variant="h1">Welcome to AnniGo!</AppText>
            <AppText color={colors.textSecondary} style={styles.sub}>
              What should we call you?
            </AppText>
            <Input icon="account-outline" placeholder="Your name" value={name} onChangeText={setName} autoFocus maxLength={40} onSubmitEditing={finish} />
          </ScrollView>
          <View style={styles.footer}>
            <Button title="Let's go" iconRight="arrow-right" size="lg" onPress={finish} disabled={name.trim().length < 2} />
          </View>
        </KeyboardAvoidingView>
      </Screen>
    );
  }

  return (
    <Screen bg={colors.white} edges={['top', 'bottom']}>
      <Header back transparent />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <AppText variant="h1">Verify your number</AppText>
          <AppText color={colors.textSecondary} style={styles.sub}>
            Code sent to <AppText weight="semibold">+91 {phone}</AppText>
          </AppText>

          <Pressable onPress={() => inputRef.current?.focus()} style={styles.boxes}>
            {Array.from({ length: LEN }).map((_, i) => {
              const active = i === otp.length;
              return (
                <View key={i} style={[styles.box, active && styles.boxActive, !!error && styles.boxError, !!otp[i] && styles.boxFilled]}>
                  <AppText style={styles.digit}>{otp[i] ?? ''}</AppText>
                </View>
              );
            })}
          </Pressable>
          {/* single hidden input = reliable paste / SMS autofill on Android */}
          <TextInput
            ref={inputRef}
            value={otp}
            onChangeText={t => {
              const v = t.replace(/\D/g, '').slice(0, LEN);
              setOtp(v);
              setError('');
              if (v.length === LEN) verify(v);
            }}
            keyboardType="number-pad"
            maxLength={LEN}
            autoFocus
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            style={styles.hidden}
          />
          {error ? (
            <AppText variant="caption" color={colors.danger} style={styles.err}>
              {error}
            </AppText>
          ) : null}

          <View style={styles.resend}>
            {timer > 0 ? (
              <AppText variant="caption" color={colors.textSecondary}>
                Resend code in <AppText variant="caption" weight="semibold">00:{String(timer).padStart(2, '0')}</AppText>
              </AppText>
            ) : (
              <Pressable onPress={() => setTimer(30)} hitSlop={8}>
                <AppText variant="caption" weight="semibold" color={colors.primary}>
                  Resend code
                </AppText>
              </Pressable>
            )}
          </View>
          <InfoBanner text={`Demo OTP: ${DEMO.otp}`} icon="key-outline" />
        </ScrollView>
        <View style={styles.footer}>
          <Button title="Verify" size="lg" onPress={() => verify()} loading={loading} disabled={otp.length !== LEN} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const BOX = ms(58);
const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { paddingHorizontal: layout.hPad + 4, paddingTop: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  sub: { marginTop: 6, marginBottom: 28 },
  wave: { fontSize: 48, lineHeight: 60, marginBottom: 8 },
  boxes: { flexDirection: 'row', justifyContent: 'space-between', maxWidth: 4 * BOX + 60 },
  box: {
    width: BOX, height: BOX, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white,
  },
  boxActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  boxFilled: { borderColor: colors.primaryMid },
  boxError: { borderColor: colors.danger },
  digit: { fontFamily: fonts.bold, fontSize: ms(24), lineHeight: ms(30) },
  hidden: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  err: { marginTop: 10 },
  resend: { marginTop: 20, marginBottom: 20 },
  footer: { padding: layout.hPad, maxWidth: 560, width: '100%', alignSelf: 'center' },
});
