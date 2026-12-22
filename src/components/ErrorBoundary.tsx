import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import AppText from './AppText';
import Button from './Button';

interface State {
  error: Error | null;
}

/** Catches render errors so a single broken screen never kills the whole app. */
export default class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    // TODO: send to Crashlytics / Sentry
    console.warn('UI error', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <View style={styles.root}>
        <AppText style={styles.emoji}>😵‍💫</AppText>
        <AppText variant="h2" align="center">
          Something went wrong
        </AppText>
        <AppText color={colors.textSecondary} align="center" style={styles.msg}>
          Please try again. If this keeps happening, contact support.
        </AppText>
        <Button title="Try again" onPress={() => this.setState({ error: null })} full={false} />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: colors.bg },
  emoji: { fontSize: 56, lineHeight: 70, marginBottom: 12 },
  msg: { marginVertical: 12 },
});
