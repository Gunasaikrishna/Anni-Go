/**
 * Free in-app voice call (internet / WebRTC) — real phone numbers are never shown.
 * This screen runs a mock connection so the UX is complete. To make it real follow
 * the steps in src/services/call.ts (react-native-webrtc + socket signalling room
 * `call:<orderId>` + STUN/TURN + FCM ring for the callee).
 */
import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Avatar, Icon, Screen } from '../../components';
import { CallState } from '../../services/call';
import { colors, ms } from '../../theme';

type PeerRole = 'customer' | 'rider' | 'vendor' | 'support';

const ROLE_LABEL: Record<PeerRole, string> = {
  rider: 'Delivery partner',
  customer: 'Customer',
  vendor: 'Store',
  support: 'AnniGo Support',
};

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function PulseRing({ delay, active }: { delay: number; active: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      v.stopAnimation();
      v.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, delay, v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ring,
        {
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
        },
      ]}
    />
  );
}

function Control({ icon, label, active, disabled, onPress }: { icon: string; label: string; active?: boolean; disabled?: boolean; onPress?: () => void }) {
  return (
    <View style={[styles.ctrl, disabled && styles.disabled]}>
      <Pressable onPress={onPress} disabled={disabled} style={[styles.ctrlBtn, active && styles.ctrlActive]} android_ripple={{ color: 'rgba(255,255,255,0.2)', borderless: true }}>
        <Icon name={icon} size={26} color={active ? colors.primaryDark : colors.white} />
      </Pressable>
      <AppText variant="caption" color="rgba(255,255,255,0.8)" style={styles.ctrlLabel}>
        {label}
      </AppText>
    </View>
  );
}

export default function CallScreen() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { orderId, peerRole, peerName } = (useRoute<any>().params ?? {}) as { orderId: string; peerRole: PeerRole; peerName: string };
  const [state, setState] = useState<CallState>('connecting');
  const [secs, setSecs] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const endedRef = useRef(false);

  // mock signalling: connecting -> ringing -> connected
  useEffect(() => {
    const t1 = setTimeout(() => setState(s => (s === 'connecting' ? 'ringing' : s)), 1500);
    const t2 = setTimeout(() => setState(s => (s === 'ringing' ? 'connected' : s)), 4500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    if (state !== 'connected') return;
    const t = setInterval(() => setSecs(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [state]);

  const endCall = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    setState('ended');
    setTimeout(() => nav.canGoBack() && nav.goBack(), 900);
  }, [nav]);

  // hardware back = hang up
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      endCall();
      return true;
    });
    return () => sub.remove();
  }, [endCall]);

  const statusText =
    state === 'connecting' ? 'Connecting…' : state === 'ringing' ? 'Ringing…' : state === 'connected' ? mmss(secs) : `Call ended · ${mmss(secs)}`;
  const role = ROLE_LABEL[peerRole] ?? 'AnniGo';
  const name = peerName || role;

  return (
    <Screen bg={colors.primaryDark} barColor={colors.primaryDark} light edges={['top']}>
      {/* layered "gradient" */}
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <View style={styles.top}>
        <View style={styles.privacy}>
          <AppText variant="small" color={colors.white}>
            🔒 Free internet call · numbers are hidden
          </AppText>
        </View>
        {orderId ? (
          <AppText variant="caption" color="rgba(255,255,255,0.6)" style={styles.order}>
            Order #{orderId}
          </AppText>
        ) : null}
      </View>

      <View style={styles.center}>
        <View style={styles.avatarWrap}>
          <PulseRing delay={0} active={state !== 'ended' && state !== 'connected'} />
          <PulseRing delay={600} active={state !== 'ended' && state !== 'connected'} />
          <PulseRing delay={1200} active={state !== 'ended' && state !== 'connected'} />
          <View style={styles.avatarBorder}>
            <Avatar name={name} size={ms(112)} color={colors.primaryMid} />
          </View>
        </View>
        <AppText variant="h2" color={colors.white} align="center" style={styles.name} numberOfLines={1}>
          {name}
        </AppText>
        <AppText variant="body" color={colors.accent} align="center">
          {role}
        </AppText>
        <AppText variant="h3" color={state === 'ended' ? '#FF9B9B' : 'rgba(255,255,255,0.85)'} align="center" style={styles.status}>
          {statusText}
        </AppText>
      </View>

      <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
        <View style={styles.ctrlRow}>
          <Control icon={muted ? 'microphone-off' : 'microphone'} label={muted ? 'Unmute' : 'Mute'} active={muted} onPress={() => setMuted(m => !m)} disabled={state === 'ended'} />
          <Control icon={speaker ? 'volume-high' : 'volume-medium'} label="Speaker" active={speaker} onPress={() => setSpeaker(s => !s)} disabled={state === 'ended'} />
          <Control icon="dialpad" label="Keypad" disabled />
        </View>
        <Pressable onPress={endCall} disabled={state === 'ended'} style={({ pressed }) => [styles.end, (pressed || state === 'ended') && styles.endPressed]}>
          <Icon name="phone-hangup" size={34} color={colors.white} />
        </Pressable>
        <AppText variant="small" color="rgba(255,255,255,0.55)" align="center" style={styles.endLabel}>
          {state === 'ended' ? 'Call ended' : 'End call'}
        </AppText>
      </View>
    </Screen>
  );
}

const AV = ms(112);

const styles = StyleSheet.create({
  glowTop: {
    position: 'absolute', top: -160, left: -80, right: -80, height: 420, borderRadius: 300, backgroundColor: colors.primary, opacity: 0.9,
  },
  glowBottom: {
    position: 'absolute', bottom: -220, left: -120, right: -120, height: 420, borderRadius: 300, backgroundColor: '#05271D', opacity: 0.9,
  },
  top: { alignItems: 'center', paddingTop: 16 },
  privacy: { backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  order: { marginTop: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  avatarWrap: { width: AV + 16, height: AV + 16, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  ring: { position: 'absolute', width: AV + 16, height: AV + 16, borderRadius: (AV + 16) / 2, backgroundColor: colors.accent },
  avatarBorder: { padding: 6, borderRadius: (AV + 12) / 2, backgroundColor: 'rgba(255,255,255,0.15)' },
  name: { marginBottom: 2 },
  status: { marginTop: 16, fontVariant: ['tabular-nums'] },
  bottom: { alignItems: 'center' },
  ctrlRow: { flexDirection: 'row', justifyContent: 'space-evenly', alignSelf: 'stretch', marginBottom: 28, paddingHorizontal: 24 },
  ctrl: { alignItems: 'center' },
  disabled: { opacity: 0.4 },
  ctrlBtn: { width: ms(62), height: ms(62), borderRadius: ms(31), backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  ctrlActive: { backgroundColor: colors.white },
  ctrlLabel: { marginTop: 8 },
  end: { width: ms(74), height: ms(74), borderRadius: ms(37), backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' },
  endPressed: { opacity: 0.75 },
  endLabel: { marginTop: 8 },
});
