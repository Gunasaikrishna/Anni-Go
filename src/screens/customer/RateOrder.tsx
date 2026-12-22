import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText, Avatar, Button, Card, Chip, EmojiTile, EmptyState, Header, Input, Screen, StarInput,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { submitRating } from '../../store/actions';
import { colors, layout, ms, shadow } from '../../theme';

const STORE_TAGS = {
  good: ['Great taste', 'Hot & fresh', 'Good packaging', 'Value for money', 'Fresh produce', 'Good quality'],
  bad: ['Items missing', 'Poor quality', 'Bad packaging', 'Not fresh', 'Wrong item'],
};
const RIDER_TAGS = {
  good: ['Polite rider', 'On time', 'Followed instructions', 'Careful handling'],
  bad: ['Late delivery', 'Rude behaviour', 'Did not call', 'Spilled items'],
};
const LABELS = ['', 'Terrible', 'Bad', 'Okay', 'Good', 'Loved it!'];

export default function RateOrder() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { orderId } = useRoute<any>().params as { orderId: string };
  const dispatch = useAppDispatch();
  const order = useAppSelector(s => s.orders.list.find(o => o.id === orderId));
  const rider = useAppSelector(s => s.partners.riders.find(r => r.id === order?.riderId));
  const [storeStars, setStoreStars] = useState(0);
  const [riderStars, setRiderStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [done, setDone] = useState(false);
  const pop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!done) return;
    Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    const t = setTimeout(() => nav.goBack(), 1800);
    return () => clearTimeout(t);
  }, [done, pop, nav]);

  if (!order) {
    return (
      <Screen>
        <Header title="Rate order" />
        <EmptyState emoji="⭐" title="Order not found" action="Go back" onAction={() => nav.goBack()} />
      </Screen>
    );
  }

  if (done) {
    return (
      <Screen bg={colors.primary} light>
        <View style={styles.center}>
          <Animated.View style={{ transform: [{ scale: pop }] }}>
            <EmojiTile emoji="💚" size={ms(110)} rounded={ms(55)} bg={colors.accent} />
          </Animated.View>
          <AppText variant="h2" color={colors.white} style={styles.mt20}>
            Thanks for the feedback!
          </AppText>
          <AppText variant="body" color="rgba(255,255,255,0.8)" align="center" style={styles.mt6}>
            It helps {order.storeName} and our delivery partners serve you better.
          </AppText>
        </View>
      </Screen>
    );
  }

  const toggle = (t: string) => setTags(prev => (prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]));
  const storeTags = storeStars ? (storeStars >= 4 ? STORE_TAGS.good : STORE_TAGS.bad) : [];
  const riderTags = riderStars ? (riderStars >= 4 ? RIDER_TAGS.good : RIDER_TAGS.bad) : [];
  const canSubmit = storeStars > 0 && (!order.riderId || riderStars > 0);

  const submit = () => {
    const note = [tags.join(', '), comment.trim()].filter(Boolean).join(' — ');
    dispatch(submitRating(order.id, storeStars, riderStars || storeStars, note || undefined));
    setDone(true);
  };

  return (
    <Screen bg={colors.bg}>
      <Header title="Rate your order" subtitle={`#${order.id}`} />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Card style={styles.mb14}>
            <View style={styles.centerBlock}>
              <EmojiTile emoji={order.storeEmoji} size={64} />
              <AppText variant="h3" align="center" style={styles.mt10}>
                {order.storeName}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary} style={styles.mb12}>
                How was the {order.category === 'food' ? 'food' : 'order'}?
              </AppText>
              <StarInput value={storeStars} onChange={setStoreStars} size={40} />
              <AppText variant="title" color={colors.accentDark} style={styles.label}>
                {LABELS[storeStars]}
              </AppText>
            </View>
            {storeTags.length ? (
              <View style={styles.tags}>
                {storeTags.map(t => (
                  <Chip key={t} label={t} active={tags.includes(t)} onPress={() => toggle(t)} style={styles.tag} />
                ))}
              </View>
            ) : null}
          </Card>

          {rider ? (
            <Card style={styles.mb14}>
              <View style={styles.centerBlock}>
                <Avatar name={rider.name} color={rider.avatarColor} size={60} />
                <AppText variant="h3" align="center" style={styles.mt10}>
                  {rider.name}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} style={styles.mb12}>
                  How was your delivery experience?
                </AppText>
                <StarInput value={riderStars} onChange={setRiderStars} size={40} />
                <AppText variant="title" color={colors.accentDark} style={styles.label}>
                  {LABELS[riderStars]}
                </AppText>
              </View>
              {riderTags.length ? (
                <View style={styles.tags}>
                  {riderTags.map(t => (
                    <Chip key={t} label={t} active={tags.includes(t)} onPress={() => toggle(t)} style={styles.tag} />
                  ))}
                </View>
              ) : null}
            </Card>
          ) : null}

          <Input
            label="Anything else? (optional)"
            placeholder="Tell us more about your experience"
            multiline
            value={comment}
            onChangeText={setComment}
            maxLength={300}
          />
        </ScrollView>
      </KeyboardAvoidingView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Button title="Submit rating" icon="send" onPress={submit} disabled={!canSubmit} size="lg" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  mt6: { marginTop: 6 },
  mt10: { marginTop: 10 },
  mt20: { marginTop: 20 },
  mb12: { marginBottom: 12 },
  mb14: { marginBottom: 14 },
  scroll: { padding: layout.hPad, paddingBottom: 30 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  centerBlock: { alignItems: 'center' },
  label: { marginTop: 8, minHeight: 22 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 10 },
  tag: { marginBottom: 8 },
  footer: { paddingHorizontal: layout.hPad, paddingTop: 12, backgroundColor: colors.white, ...shadow(12) },
});
