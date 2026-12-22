import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Button, Header, Icon, Row, Screen } from '../../components';
import { colors, layout, radius } from '../../theme';

export interface WizardStep {
  title: string;
  subtitle: string;
  render: () => React.ReactNode;
  /** return an error message to block "Next" */
  validate: () => string | null;
}

/** Shared multi-step registration shell (progress bar, back/next, keyboard safe). */
export default function RegisterWizard({
  title, steps, onSubmit, submitting,
}: { title: string; steps: WizardStep[]; onSubmit: () => void; submitting?: boolean }) {
  const [i, setI] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  const next = () => {
    const e = step.validate();
    setError(e);
    if (e) return;
    if (last) onSubmit();
    else setI(i + 1);
  };

  return (
    <Screen bg={colors.white} edges={['top', 'bottom']}>
      <Header title={title} subtitle={`Step ${i + 1} of ${steps.length}`} onBack={i > 0 ? () => { setError(null); setI(i - 1); } : undefined} />
      <View style={styles.progress}>
        {steps.map((s, idx) => (
          <View key={s.title} style={[styles.seg, idx <= i && styles.segOn]} />
        ))}
      </View>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <AppText variant="h2">{step.title}</AppText>
          <AppText color={colors.textSecondary} style={styles.sub}>
            {step.subtitle}
          </AppText>
          {step.render()}
          {error ? (
            <Row style={styles.err}>
              <Icon name="alert-circle-outline" size={18} color={colors.danger} />
              <AppText variant="caption" color={colors.danger} style={styles.errText}>
                {error}
              </AppText>
            </Row>
          ) : null}
        </ScrollView>
        <View style={styles.footer}>
          <Button title={last ? 'Submit for verification' : 'Continue'} iconRight={last ? 'check' : 'arrow-right'} size="lg" onPress={next} loading={submitting} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

export const FieldLabel = ({ children }: { children: string }) => (
  <AppText variant="caption" weight="medium" color={colors.textSecondary} style={styles.label}>
    {children}
  </AppText>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  progress: { flexDirection: 'row', paddingHorizontal: layout.hPad, paddingVertical: 10, gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.divider },
  segOn: { backgroundColor: colors.accent },
  body: { paddingHorizontal: layout.hPad + 4, paddingTop: 8, paddingBottom: 24, maxWidth: 640, width: '100%', alignSelf: 'center' },
  sub: { marginTop: 4, marginBottom: 20 },
  footer: { padding: layout.hPad, maxWidth: 640, width: '100%', alignSelf: 'center' },
  err: { backgroundColor: colors.dangerLight, padding: 10, borderRadius: radius.md, marginTop: 6 },
  errText: { marginLeft: 6, flex: 1 },
  label: { marginBottom: 8 },
});
