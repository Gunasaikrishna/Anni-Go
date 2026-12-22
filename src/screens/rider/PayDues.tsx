import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Linking, ScrollView, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Card, Header, Icon, InfoBanner, Input, Row, Screen } from '../../components';
import { COMPANY_UPI } from '../../data/people';
import { useAppDispatch, useAppSelector } from '../../store';
import { depositCod } from '../../store/actions';
import { colors, layout, radius, shadow, spacing } from '../../theme';
import { formatINR } from '../../utils/format';
import { useMyWallet } from './shared';

export default function PayDues() {
  const nav = useNavigation<any>();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const riderId = useAppSelector(s => s.auth.user?.id ?? '');
  const wallet = useMyWallet();
  const [amountText, setAmountText] = useState(String(Math.round(wallet.codHeld)));
  const [utr, setUtr] = useState('');
  const [step, setStep] = useState<'pay' | 'confirm' | 'done'>('pay');
  const [error, setError] = useState('');
  const [paid, setPaid] = useState(0);

  const amount = Math.min(Math.max(0, parseInt(amountText.replace(/\D/g, ''), 10) || 0), Math.round(wallet.codHeld));

  const upiUrl = useMemo(
    () =>
      `upi://pay?pa=${COMPANY_UPI.vpa}&pn=${encodeURIComponent(COMPANY_UPI.name)}&am=${amount}&cu=INR&tn=COD%20deposit%20${riderId}`,
    [amount, riderId],
  );

  const openUpi = () =>
    Linking.openURL(upiUrl).catch(() =>
      Alert.alert('No UPI app found', 'Install Google Pay, PhonePe, Paytm or BHIM — or scan the QR from another phone.'),
    );

  const confirm = () => {
    if (!/^\d{12}$/.test(utr)) return setError('Enter the 12-digit UPI reference (UTR) from your payment app');
    dispatch(depositCod(riderId, amount, utr)); // TODO: POST /rider/wallet/deposit — server verifies with bank statement
    setPaid(amount);
    setStep('done');
  };

  if (step === 'done') {
    return (
      <Screen bg={colors.primary} barColor={colors.primary} light edges={['top']}>
        <View style={styles.done}>
          <View style={styles.doneIcon}>
            <Icon name="check-bold" size={52} color={colors.primaryDark} />
          </View>
          <AppText variant="h2" color={colors.white} align="center">
            Deposit recorded
          </AppText>
          <AppText variant="body" color="rgba(255,255,255,0.8)" align="center" style={styles.mt8}>
            {formatINR(paid)} · UPI ref {utr}
          </AppText>
          <AppText variant="caption" color="rgba(255,255,255,0.7)" align="center" style={styles.mt8}>
            Remaining cash in hand: {formatINR(wallet.codHeld)}
          </AppText>
          <Button title="Done" variant="accent" size="lg" onPress={() => nav.goBack()} style={styles.doneBtn} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title="Deposit COD cash" subtitle="Pay AnniGo via UPI" />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {wallet.codHeld <= 0 ? (
            <InfoBanner icon="check-circle-outline" color={colors.success} bg={colors.successLight} text="You have no COD cash to deposit. Great job!" />
          ) : (
            <>
              <Card style={styles.amountCard}>
                <AppText variant="caption" color={colors.textSecondary}>
                  Cash in hand
                </AppText>
                <AppText variant="h2" color={colors.accentDark}>
                  {formatINR(wallet.codHeld)}
                </AppText>
                <Input
                  label="Amount to deposit"
                  prefix="₹"
                  keyboardType="number-pad"
                  value={amountText}
                  onChangeText={t => setAmountText(t.replace(/\D/g, ''))}
                  hint="You can deposit part of the amount now"
                  containerStyle={styles.mt12}
                />
              </Card>

              <Card style={styles.qrCard}>
                <AppText variant="title" align="center">
                  Scan & pay {formatINR(amount)}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} align="center" style={styles.mb12}>
                  Any UPI app · {COMPANY_UPI.vpa}
                </AppText>
                <View style={styles.qrBox}>
                  {amount > 0 ? (
                    <QRCode
                      value={upiUrl}
                      size={200}
                      color={colors.primaryDark}
                      backgroundColor={colors.white}
                      logo={require('../../assets/images/icon.png')}
                      logoSize={44}
                      logoBorderRadius={10}
                      logoBackgroundColor={colors.white}
                      ecl="M"
                    />
                  ) : (
                    <View style={styles.qrEmpty}>
                      <AppText variant="caption" color={colors.muted}>
                        Enter an amount
                      </AppText>
                    </View>
                  )}
                </View>
                <AppText variant="small" color={colors.muted} align="center" style={styles.mt8}>
                  {COMPANY_UPI.name}
                </AppText>
                <Button title="Pay with UPI app" icon="cellphone-arrow-down" variant="light" onPress={openUpi} disabled={amount <= 0} style={styles.mt12} />
              </Card>

              {step === 'confirm' ? (
                <Card style={styles.block}>
                  <Input
                    label="UPI reference / UTR"
                    placeholder="12-digit number from your payment app"
                    keyboardType="number-pad"
                    maxLength={12}
                    icon="pound"
                    value={utr}
                    onChangeText={t => {
                      setUtr(t.replace(/\D/g, ''));
                      setError('');
                    }}
                    error={error}
                  />
                  <AppText variant="small" color={colors.muted}>
                    AnniGo matches this with the bank statement before closing the deposit.
                  </AppText>
                </Card>
              ) : null}
            </>
          )}
        </ScrollView>
        {wallet.codHeld > 0 ? (
          <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            {step === 'pay' ? (
              <Button title="I have paid" icon="check" size="lg" disabled={amount <= 0} onPress={() => setStep('confirm')} />
            ) : (
              <Row>
                <Button title="Back" variant="outline" onPress={() => setStep('pay')} style={styles.flex} />
                <View style={styles.gap} />
                <Button title={`Confirm ${formatINR(amount)}`} icon="check-decagram" onPress={confirm} style={styles.flex2} />
              </Row>
            )}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flex2: { flex: 2 },
  gap: { width: 10 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mb12: { marginBottom: 12 },
  content: { padding: layout.hPad, paddingBottom: 40 },
  amountCard: { marginBottom: spacing.md },
  qrCard: { marginBottom: spacing.md, alignItems: 'stretch' },
  qrBox: {
    alignSelf: 'center', padding: 14, borderRadius: radius.lg, backgroundColor: colors.white,
    borderWidth: 2, borderColor: colors.primaryLight, ...shadow(2),
  },
  qrEmpty: { width: 200, height: 200, alignItems: 'center', justifyContent: 'center' },
  block: { marginBottom: spacing.md },
  bar: { backgroundColor: colors.white, paddingHorizontal: layout.hPad, paddingTop: 12, ...shadow(12) },
  done: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  doneIcon: {
    width: 100, height: 100, borderRadius: 50, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
  doneBtn: { marginTop: 28, alignSelf: 'stretch' },
});
