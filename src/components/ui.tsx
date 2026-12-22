/**
 * Small shared building blocks. Import from 'src/components'.
 */
import React, { memo, useEffect, useRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, layout, ms, radius, shadow, spacing } from '../theme';
import { OrderStatus } from '../types';
import AppText from './AppText';
import Icon from './Icon';

// ---------------------------------------------------------------- Card
export const Card = memo(
  ({
    children,
    style,
    onPress,
    padded = true,
  }: {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    onPress?: () => void;
    padded?: boolean;
  }) => {
    const content = [styles.card, padded && styles.cardPad, style];
    if (!onPress) return <View style={content}>{children}</View>;
    return (
      <Pressable
        onPress={onPress}
        android_ripple={{ color: colors.primaryLight }}
        style={({ pressed }) => [...content, pressed && styles.pressed]}
      >
        {children}
      </Pressable>
    );
  },
);

// ---------------------------------------------------------------- Row / Spacer / Divider
export const Row = ({
  children,
  style,
  between,
  center = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  between?: boolean;
  center?: boolean;
}) => (
  <View
    style={[
      { flexDirection: 'row', alignItems: center ? 'center' : 'flex-start' },
      between && { justifyContent: 'space-between' },
      style,
    ]}
  >
    {children}
  </View>
);
export const Spacer = ({ h = 0, w = 0 }: { h?: number; w?: number }) => (
  <View style={{ height: h, width: w }} />
);
export const Divider = ({ style }: { style?: StyleProp<ViewStyle> }) => (
  <View style={[styles.divider, style]} />
);
export const DashedDivider = () => <View style={styles.dashed} />;

// ---------------------------------------------------------------- Chip
export const Chip = memo(
  ({
    label,
    active,
    onPress,
    icon,
    emoji,
    style,
  }: {
    label: string;
    active?: boolean;
    onPress?: () => void;
    icon?: string;
    emoji?: string;
    style?: StyleProp<ViewStyle>;
  }) => (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active ? styles.chipActive : null, style]}
    >
      {emoji ? <AppText style={styles.chipEmoji}>{emoji}</AppText> : null}
      {icon ? (
        <Icon
          name={icon}
          size={16}
          color={active ? colors.white : colors.primary}
          style={styles.chipIcon}
        />
      ) : null}
      <AppText
        variant="caption"
        weight="medium"
        color={active ? colors.white : colors.text}
      >
        {label}
      </AppText>
    </Pressable>
  ),
);

// ---------------------------------------------------------------- Badge
export const Badge = memo(
  ({
    label,
    color = colors.primary,
    bg = colors.primaryLight,
    icon,
    style,
  }: {
    label: string;
    color?: string;
    bg?: string;
    icon?: string;
    style?: StyleProp<ViewStyle>;
  }) => (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      {icon ? (
        <Icon name={icon} size={12} color={color} style={styles.badgeIcon} />
      ) : null}
      <AppText
        variant="small"
        weight="semibold"
        color={color}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </View>
  ),
);

// ---------------------------------------------------------------- Order status
export const STATUS_META: Record<
  OrderStatus,
  { label: string; color: string; bg: string; icon: string }
> = {
  placed: {
    label: 'Order placed',
    color: colors.info,
    bg: colors.infoLight,
    icon: 'receipt-text-outline',
  },
  accepted: {
    label: 'Preparing',
    color: colors.warning,
    bg: colors.warningLight,
    icon: 'chef-hat',
  },
  packed: {
    label: 'Packed · finding rider',
    color: colors.purple,
    bg: colors.purpleLight,
    icon: 'package-variant-closed',
  },
  rider_assigned: {
    label: 'Rider assigned',
    color: colors.primaryMid,
    bg: colors.primaryLight,
    icon: 'account-check-outline',
  },
  picked_up: {
    label: 'Out for delivery',
    color: colors.accentDark,
    bg: colors.accentLight,
    icon: 'moped-outline',
  },
  delivered: {
    label: 'Delivered',
    color: colors.success,
    bg: colors.successLight,
    icon: 'check-circle-outline',
  },
  cancelled: {
    label: 'Cancelled',
    color: colors.danger,
    bg: colors.dangerLight,
    icon: 'close-circle-outline',
  },
  rejected: {
    label: 'Rejected by store',
    color: colors.danger,
    bg: colors.dangerLight,
    icon: 'store-remove-outline',
  },
};

export const StatusPill = memo(
  ({
    status,
    style,
  }: {
    status: OrderStatus;
    style?: StyleProp<ViewStyle>;
  }) => {
    const m = STATUS_META[status];
    return (
      <Badge
        label={m.label}
        color={m.color}
        bg={m.bg}
        icon={m.icon}
        style={style}
      />
    );
  },
);

// ---------------------------------------------------------------- Emoji tile (image fallback)
export const EmojiTile = memo(
  ({
    emoji,
    size = 56,
    bg = colors.primarySoft,
    rounded = radius.md,
    style,
  }: {
    emoji: string;
    size?: number;
    bg?: string;
    rounded?: number;
    style?: StyleProp<ViewStyle>;
  }) => (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: rounded,
          backgroundColor: bg,
        },
        styles.center,
        style,
      ]}
    >
      <AppText
        allowFontScaling={false}
        style={{ fontSize: size * 0.5, lineHeight: size * 0.62 }}
      >
        {emoji}
      </AppText>
    </View>
  ),
);

// ---------------------------------------------------------------- Avatar
export const Avatar = memo(
  ({
    name,
    size = 44,
    color = colors.primary,
  }: {
    name: string;
    size?: number;
    color?: string;
  }) => {
    const initials = name
      .split(' ')
      .map(w => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
    return (
      <View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
          },
          styles.center,
        ]}
      >
        <AppText
          weight="semibold"
          color={colors.white}
          style={{ fontSize: size * 0.38, lineHeight: size * 0.5 }}
        >
          {initials}
        </AppText>
      </View>
    );
  },
);

// ---------------------------------------------------------------- Rating
export const RatingBadge = memo(
  ({ value, style }: { value: number; style?: StyleProp<ViewStyle> }) => (
    <View
      style={[
        styles.rating,
        {
          backgroundColor:
            value >= 4
              ? colors.success
              : value >= 3.5
              ? colors.warning
              : colors.danger,
        },
        style,
      ]}
    >
      <AppText variant="small" weight="bold" color={colors.white}>
        {value.toFixed(1)}
      </AppText>
      <Icon
        name="star"
        size={11}
        color={colors.white}
        style={styles.ratingStar}
      />
    </View>
  ),
);

export const StarInput = memo(
  ({
    value,
    onChange,
    size = 36,
  }: {
    value: number;
    onChange: (v: number) => void;
    size?: number;
  }) => (
    <Row>
      {[1, 2, 3, 4, 5].map(i => (
        <Pressable
          key={i}
          onPress={() => onChange(i)}
          hitSlop={6}
          style={styles.star}
        >
          <Icon
            name={i <= value ? 'star' : 'star-outline'}
            size={size}
            color={i <= value ? colors.accent : colors.muted}
          />
        </Pressable>
      ))}
    </Row>
  ),
);

// ---------------------------------------------------------------- Veg mark
export const VegMark = memo(({ veg }: { veg?: boolean }) =>
  veg === undefined ? null : (
    <View
      style={[styles.veg, { borderColor: veg ? colors.veg : colors.nonVeg }]}
    >
      <View
        style={[
          styles.vegDot,
          { backgroundColor: veg ? colors.veg : colors.nonVeg },
        ]}
      />
    </View>
  ),
);

// ---------------------------------------------------------------- Toggle (animated switch)
export const Toggle = memo(
  ({
    value,
    onChange,
    activeColor = colors.success,
    width = 52,
  }: {
    value: boolean;
    onChange: (v: boolean) => void;
    activeColor?: string;
    width?: number;
  }) => {
    const anim = useRef(new Animated.Value(value ? 1 : 0)).current;
    useEffect(() => {
      Animated.timing(anim, {
        toValue: value ? 1 : 0,
        duration: 180,
        useNativeDriver: false,
      }).start();
    }, [value, anim]);
    const h = width * 0.56;
    const knob = h - 6;
    return (
      <Pressable onPress={() => onChange(!value)} hitSlop={8}>
        <Animated.View
          style={{
            width,
            height: h,
            borderRadius: h / 2,
            padding: 3,
            backgroundColor: anim.interpolate({
              inputRange: [0, 1],
              outputRange: ['#CBD5D1', activeColor],
            }),
          }}
        >
          <Animated.View
            style={{
              width: knob,
              height: knob,
              borderRadius: knob / 2,
              backgroundColor: colors.white,
              ...shadow(2),
              transform: [
                {
                  translateX: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, width - knob - 6],
                  }),
                },
              ],
            }}
          />
        </Animated.View>
      </Pressable>
    );
  },
);

// ---------------------------------------------------------------- Quantity stepper
export const QtyStepper = memo(
  ({
    qty,
    onAdd,
    onRemove,
    compact,
  }: {
    qty: number;
    onAdd: () => void;
    onRemove: () => void;
    compact?: boolean;
  }) => {
    const w = compact ? ms(84) : ms(96);
    if (qty <= 0) {
      return (
        <Pressable onPress={onAdd} style={[styles.addBtn, { width: w }]}>
          <AppText variant="caption" weight="bold" color={colors.primary}>
            ADD
          </AppText>
          <Icon
            name="plus"
            size={14}
            color={colors.primary}
            style={styles.addPlus}
          />
        </Pressable>
      );
    }
    return (
      <View style={[styles.stepper, { width: w }]}>
        <Pressable onPress={onRemove} hitSlop={8} style={styles.stepBtn}>
          <Icon name="minus" size={16} color={colors.white} />
        </Pressable>
        <AppText variant="title" weight="bold" color={colors.white}>
          {qty}
        </AppText>
        <Pressable onPress={onAdd} hitSlop={8} style={styles.stepBtn}>
          <Icon name="plus" size={16} color={colors.white} />
        </Pressable>
      </View>
    );
  },
);

// ---------------------------------------------------------------- Section header
export const SectionHeader = memo(
  ({
    title,
    action,
    onAction,
    style,
    subtitle,
  }: {
    title: string;
    action?: string;
    onAction?: () => void;
    style?: StyleProp<ViewStyle>;
    subtitle?: string;
  }) => (
    <Row between style={[styles.section, style]}>
      <View style={styles.flex}>
        <AppText variant="h3">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.textSecondary}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <AppText variant="caption" weight="semibold" color={colors.primary}>
            {action}
          </AppText>
        </Pressable>
      ) : null}
    </Row>
  ),
);

// ---------------------------------------------------------------- Empty state
export const EmptyState = memo(
  ({
    emoji = '📦',
    title,
    message,
    action,
    onAction,
  }: {
    emoji?: string;
    title: string;
    message?: string;
    action?: string;
    onAction?: () => void;
  }) => (
    <View style={styles.empty}>
      <EmojiTile
        emoji={emoji}
        size={96}
        rounded={48}
        bg={colors.primaryLight}
      />
      <AppText variant="h3" align="center" style={styles.emptyTitle}>
        {title}
      </AppText>
      {message ? (
        <AppText variant="body" color={colors.textSecondary} align="center">
          {message}
        </AppText>
      ) : null}
      {action ? (
        <Pressable onPress={onAction} style={styles.emptyBtn}>
          <AppText variant="title" color={colors.white}>
            {action}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  ),
);

// ---------------------------------------------------------------- Stat card
export const StatCard = memo(
  ({
    label,
    value,
    icon,
    color = colors.primary,
    bg = colors.primaryLight,
    delta,
    style,
  }: {
    label: string;
    value: string;
    icon: string;
    color?: string;
    bg?: string;
    delta?: string;
    style?: StyleProp<ViewStyle>;
  }) => (
    <View style={[styles.card, styles.cardPad, styles.stat, style]}>
      <View style={[styles.statIcon, { backgroundColor: bg }]}>
        <Icon name={icon} size={20} color={color} />
      </View>
      <AppText variant="h3" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
        {label}
      </AppText>
      {delta ? (
        <AppText
          variant="small"
          color={delta.startsWith('-') ? colors.danger : colors.success}
          style={styles.delta}
        >
          {delta}
        </AppText>
      ) : null}
    </View>
  ),
);

// ---------------------------------------------------------------- Key/value line (bills)
export const KV = memo(
  ({
    k,
    v,
    bold,
    color,
    strike,
    style,
    kStyle,
  }: {
    k: string;
    v: string;
    bold?: boolean;
    color?: string;
    strike?: string;
    style?: StyleProp<ViewStyle>;
    kStyle?: StyleProp<TextStyle>;
  }) => (
    <Row between style={[styles.kv, style]}>
      <AppText
        variant={bold ? 'title' : 'body'}
        color={bold ? colors.text : colors.textSecondary}
        style={kStyle}
      >
        {k}
      </AppText>
      <Row>
        {strike ? (
          <AppText variant="caption" color={colors.muted} style={styles.strike}>
            {strike}
          </AppText>
        ) : null}
        <AppText
          variant={bold ? 'title' : 'body'}
          weight={bold ? 'bold' : 'medium'}
          color={color ?? colors.text}
        >
          {v}
        </AppText>
      </Row>
    </Row>
  ),
);

// ---------------------------------------------------------------- Segmented tabs
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { key: T; label: string; icon?: string; count?: number }[];
  value: T;
  onChange: (k: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.segWrap, style]}
    >
      {options.map(o => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            style={[styles.seg, active && styles.segActive]}
          >
            {o.icon ? (
              <Icon
                name={o.icon}
                size={16}
                color={active ? colors.white : colors.textSecondary}
                style={styles.chipIcon}
              />
            ) : null}
            <AppText
              variant="caption"
              weight="semibold"
              color={active ? colors.white : colors.textSecondary}
            >
              {o.label}
            </AppText>
            {o.count !== undefined ? (
              <View
                style={[
                  styles.segCount,
                  { backgroundColor: active ? colors.accent : colors.border },
                ]}
              >
                <AppText
                  variant="small"
                  weight="bold"
                  color={active ? colors.primaryDark : colors.textSecondary}
                >
                  {o.count}
                </AppText>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

// ---------------------------------------------------------------- Bottom sheet
export function Sheet({
  visible,
  onClose,
  children,
  title,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.grabber} />
          {title ? (
            <Row between style={styles.sheetHead}>
              <AppText variant="h3">{title}</AppText>
              <Pressable onPress={onClose} hitSlop={10}>
                <Icon name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </Row>
          ) : null}
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---------------------------------------------------------------- Skeleton shimmer (for API loading later)
export const Skeleton = memo(
  ({
    w = '100%',
    h = 16,
    r = 8,
    style,
  }: {
    w?: number | `${number}%`;
    h?: number;
    r?: number;
    style?: StyleProp<ViewStyle>;
  }) => {
    const a = useRef(new Animated.Value(0.5)).current;
    useEffect(() => {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(a, {
            toValue: 1,
            duration: 650,
            useNativeDriver: true,
          }),
          Animated.timing(a, {
            toValue: 0.5,
            duration: 650,
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }, [a]);
    return (
      <Animated.View
        style={[
          {
            width: w,
            height: h,
            borderRadius: r,
            backgroundColor: colors.border,
            opacity: a,
          },
          style,
        ]}
      />
    );
  },
);

// ---------------------------------------------------------------- Info banner
export const InfoBanner = memo(
  ({
    text,
    icon = 'information-outline',
    color = colors.info,
    bg = colors.infoLight,
    style,
  }: {
    text: string;
    icon?: string;
    color?: string;
    bg?: string;
    style?: StyleProp<ViewStyle>;
  }) => (
    <Row style={[styles.info, { backgroundColor: bg }, style]} center={false}>
      <Icon name={icon} size={18} color={color} style={styles.infoIcon} />
      <AppText variant="caption" color={color} style={styles.flex}>
        {text}
      </AppText>
    </Row>
  ),
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    ...shadow(2),
    overflow: 'hidden',
  },
  cardPad: { padding: spacing.lg },
  pressed: { opacity: 0.94 },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  dashed: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    marginVertical: spacing.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: ms(36),
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipEmoji: { marginRight: 6, fontSize: 15 },
  chipIcon: { marginRight: 6 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  badgeIcon: { marginRight: 4 },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ratingStar: { marginLeft: 2 },
  star: { marginRight: 6 },
  veg: {
    width: 14,
    height: 14,
    borderWidth: 1.5,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vegDot: { width: 6, height: 6, borderRadius: 3 },
  addBtn: {
    height: ms(34),
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow(2),
  },
  addPlus: { marginLeft: 2 },
  stepper: {
    height: ms(34),
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    ...shadow(2),
  },
  stepBtn: { padding: 4 },
  section: { marginTop: spacing.xl, marginBottom: spacing.md },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    flex: 1,
  },
  emptyTitle: { marginTop: 16, marginBottom: 6 },
  emptyBtn: {
    marginTop: 20,
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  stat: { flex: 1, minWidth: layout.isTablet ? 160 : 140 },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  delta: { marginTop: 4 },
  kv: { marginVertical: 5 },
  strike: { textDecorationLine: 'line-through', marginRight: 6 },
  segWrap: { paddingHorizontal: layout.hPad, paddingVertical: 10 },
  seg: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: ms(36),
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  segCount: {
    marginLeft: 6,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingHorizontal: layout.hPad,
    paddingTop: 10,
    maxHeight: '88%',
  },
  grabber: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginBottom: 10,
  },
  sheetHead: { marginBottom: 12 },
  info: { padding: 12, borderRadius: radius.md },
  infoIcon: { marginRight: 8 },
});
