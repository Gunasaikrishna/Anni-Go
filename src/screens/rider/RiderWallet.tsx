import { useNavigation } from '@react-navigation/native';
import React, { memo, useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { AppText, Button, Card, EmptyState, Header, Icon, InfoBanner, Row, Screen } from '../../components';
import { colors, layout, radius, spacing } from '../../theme';
import { WalletTxn } from '../../types';
import { formatDate, formatDateTime, formatINR } from '../../utils/format';
import { TXN_META, useMyWallet } from './shared';

function nextMonday() {
  const d = new Date();
  const add = ((8 - d.getDay()) % 7) || 7;
  d.setDate(d.getDate() + add);
  return d.getTime();
}

const TxnRow = memo(({ t }: { t: WalletTxn }) => {
  const m = TXN_META[t.type];
  return (
    <Row style={styles.txn}>
      <View style={[styles.txnIcon, { backgroundColor: m.bg }]}>
        <Icon name={m.icon} size={20} color={m.color} />
      </View>
      <View style={styles.txnInfo}>
        <AppText variant="body" weight="medium" numberOfLines={1}>
          {m.label}
        </AppText>
        <AppText variant="small" color={colors.muted} numberOfLines={1}>
          {t.orderId ? `#${t.orderId} · ` : ''}
          {t.note ? `${t.note} · ` : ''}
          {formatDateTime(t.at)}
        </AppText>
      </View>
      <AppText variant="title" color={m.color}>
        {m.sign}
        {formatINR(t.amount)}
      </AppText>
    </Row>
  );
});

export default function RiderWallet() {
  const nav = useNavigation<any>();
  const wallet = useMyWallet();
  const owes = wallet.net < 0;

  const renderItem = useCallback(({ item }: { item: WalletTxn }) => <TxnRow t={item} />, []);

  return (
    <Screen>
      <Header back={false} title="Wallet" subtitle="Earnings, cash & weekly settlement" />
      <FlatList
        data={wallet.txns}
        keyExtractor={t => t.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        initialNumToRender={10}
        ItemSeparatorComponent={Sep}
        ListHeaderComponent={
          <>
            <View style={styles.hero}>
              <AppText variant="caption" color="rgba(255,255,255,0.75)">
                Earnings pending payout
              </AppText>
              <AppText style={styles.heroValue} weight="bold" color={colors.white}>
                {formatINR(wallet.earnings)}
              </AppText>
              <Row style={styles.heroRow}>
                <View style={styles.heroCell}>
                  <AppText variant="small" color="rgba(255,255,255,0.7)">
                    COD cash in hand
                  </AppText>
                  <AppText variant="title" color={colors.accent}>
                    {formatINR(wallet.codHeld)}
                  </AppText>
                  <AppText variant="small" color="rgba(255,255,255,0.6)">
                    owed to AnniGo
                  </AppText>
                </View>
                <View style={styles.heroSep} />
                <View style={styles.heroCell}>
                  <AppText variant="small" color="rgba(255,255,255,0.7)">
                    Net settlement
                  </AppText>
                  <AppText variant="title" color={owes ? '#FFB4B6' : colors.white}>
                    {owes ? '−' : ''}
                    {formatINR(Math.abs(wallet.net))}
                  </AppText>
                  <AppText variant="small" color="rgba(255,255,255,0.6)">
                    on {formatDate(nextMonday())}
                  </AppText>
                </View>
              </Row>
            </View>

            {owes ? (
              <InfoBanner
                icon="alert-circle-outline"
                color={colors.danger}
                bg={colors.dangerLight}
                text={`You owe AnniGo ${formatINR(Math.abs(wallet.net))} — the COD cash you hold is more than your earnings. Pay via QR to keep receiving COD orders.`}
                style={styles.banner}
              />
            ) : (
              <InfoBanner
                icon="bank-transfer-in"
                color={colors.success}
                bg={colors.successLight}
                text={`AnniGo pays you ${formatINR(wallet.net)} on Monday${wallet.codHeld ? ' (earnings minus COD cash you hold)' : ''}.`}
                style={styles.banner}
              />
            )}

            <Button
              title={wallet.codHeld > 0 ? `Deposit COD cash · ${formatINR(wallet.codHeld)}` : 'No COD cash to deposit'}
              icon="qrcode-scan"
              variant="accent"
              disabled={wallet.codHeld <= 0}
              onPress={() => nav.navigate('PayDues')}
              style={styles.banner}
            />

            <Card style={styles.how}>
              <AppText variant="title" style={styles.howTitle}>
                How weekly settlement works
              </AppText>
              {[
                ['moped', 'Every delivery credits your payout (base + per km) to this wallet.'],
                ['cash', 'Cash you collect on COD orders belongs to AnniGo and is shown as cash in hand.'],
                ['qrcode-scan', 'Deposit COD cash anytime by scanning the AnniGo UPI QR.'],
                ['bank-transfer', 'Every Monday, earnings minus cash in hand is paid to your bank.'],
              ].map(([icon, text]) => (
                <Row key={icon} style={styles.howRow} center={false}>
                  <Icon name={icon} size={18} color={colors.primary} />
                  <AppText variant="caption" color={colors.textSecondary} style={styles.howText}>
                    {text}
                  </AppText>
                </Row>
              ))}
            </Card>

            <AppText variant="h3" style={styles.txnTitle}>
              Transactions
            </AppText>
          </>
        }
        ListEmptyComponent={<EmptyState emoji="👛" title="No transactions yet" />}
      />
    </Screen>
  );
}

const Sep = () => <View style={styles.sep} />;

const styles = StyleSheet.create({
  list: { paddingHorizontal: layout.hPad, paddingBottom: 32 },
  hero: { backgroundColor: colors.primary, borderRadius: radius.xl, padding: spacing.xl, marginTop: spacing.lg },
  heroValue: { fontSize: 34, lineHeight: 44, marginTop: 2 },
  heroRow: { marginTop: 16, alignItems: 'stretch' },
  heroCell: { flex: 1 },
  heroSep: { width: 1, backgroundColor: 'rgba(255,255,255,0.18)', marginHorizontal: 14 },
  banner: { marginTop: spacing.md },
  how: { marginTop: spacing.md },
  howTitle: { marginBottom: 8 },
  howRow: { marginTop: 8 },
  howText: { flex: 1, marginLeft: 10 },
  txnTitle: { marginTop: spacing.xl, marginBottom: 6 },
  txn: { paddingVertical: 12 },
  txnIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  txnInfo: { flex: 1, marginHorizontal: 12 },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
});
