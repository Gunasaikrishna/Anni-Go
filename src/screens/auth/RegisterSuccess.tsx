import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, EmojiTile, InfoBanner, Screen } from '../../components';
import { colors, layout, radius } from '../../theme';

export default function RegisterSuccess({
  idLabel, id, password, onLogin,
}: { idLabel: string; id: string; password: string; onLogin: () => void }) {
  return (
    <Screen bg={colors.white} edges={['top', 'bottom']}>
      <View style={styles.body}>
        <EmojiTile emoji="🎉" size={110} rounded={55} bg={colors.accentLight} style={styles.center} />
        <AppText variant="h1" align="center" style={styles.title}>
          Registration submitted!
        </AppText>
        <AppText color={colors.textSecondary} align="center">
          Our team will verify your documents within 24 hours. Save your login details:
        </AppText>
        <View style={styles.idCard}>
          <AppText variant="caption" color={colors.textSecondary}>
            {idLabel}
          </AppText>
          <AppText variant="h1" color={colors.primary} selectable>
            {id}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            Password: <AppText variant="caption" weight="semibold">{'•'.repeat(password.length)}</AppText>
          </AppText>
        </View>
        <InfoBanner text="Demo: log in as Admin (admin / admin123) → Partners → Approve, then log in with this ID." />
        <View style={styles.spacer} />
        <Button title="Go to login" size="lg" onPress={onLogin} />
        <Pressable style={styles.help} hitSlop={8}>
          <AppText variant="caption" color={colors.muted}>
            Need help? support@annigo.in
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, padding: layout.hPad + 8, alignItems: 'stretch', justifyContent: 'center', maxWidth: 560, width: '100%', alignSelf: 'center' },
  title: { marginTop: 20, marginBottom: 8 },
  idCard: {
    alignItems: 'center', padding: 20, marginVertical: 24, borderRadius: radius.lg,
    backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.primaryLight, borderStyle: 'dashed',
  },
  spacer: { height: 28 },
  center: { alignSelf: 'center' },
  help: { alignSelf: 'center', marginTop: 16 },
});
