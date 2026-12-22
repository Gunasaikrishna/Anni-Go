import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText, Avatar, Badge, Button, Card, Chip, Divider, EmojiTile, EmptyState, Header, Icon, Input, KV, RatingBadge, Row,
  Screen, Segmented, Sheet,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { selectRiderWallet } from '../../store/selectors';
import { setRiderStatus, setVendorStatus } from '../../store/slices/partnersSlice';
import { formatINR } from '../../services/pricing';
import { colors, layout } from '../../theme';
import { Rider, Store, Vendor } from '../../types';
import { formatDate } from '../../utils/format';
import { CATEGORY_LABEL, selectOrderCountByVendor } from './helpers';

type Status = 'approved' | 'pending' | 'blocked';
const STATUS_STYLE: Record<Status, { color: string; bg: string; label: string }> = {
  approved: { color: colors.success, bg: colors.successLight, label: 'Active' },
  pending: { color: colors.warning, bg: colors.warningLight, label: 'Pending' },
  blocked: { color: colors.danger, bg: colors.dangerLight, label: 'Blocked' },
};

const StatusBadge = ({ s }: { s: Status }) => <Badge label={STATUS_STYLE[s].label} color={STATUS_STYLE[s].color} bg={STATUS_STYLE[s].bg} />;

// ---------------------------------------------------------------- rows
const VendorRow = memo(
  ({ v, store, orders, onPress, onStatus }: {
    v: Vendor; store?: Store; orders: number; onPress: (v: Vendor) => void; onStatus: (id: string, s: Status) => void;
  }) => (
    <Card onPress={() => onPress(v)} style={styles.card}>
      <Row>
        <EmojiTile emoji={store?.emoji ?? '🏬'} size={48} bg={store?.color} />
        <View style={styles.body}>
          <AppText variant="title" numberOfLines={1}>
            {v.businessName}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
            {v.ownerName} · {CATEGORY_LABEL[v.category]} · {v.area}
          </AppText>
          <Row style={styles.metaRow}>
            {store ? <RatingBadge value={store.rating} /> : null}
            <AppText variant="small" color={colors.textSecondary} style={styles.metaText}>
              {orders} orders · {v.id}
            </AppText>
          </Row>
        </View>
        <StatusBadge s={v.status} />
      </Row>
      <Row style={styles.actions}>
          {v.status !== 'approved' ? (
            <Button title="Approve" icon="check" size="sm" variant="success" full={false} onPress={() => onStatus(v.id, 'approved')} style={styles.actBtn} />
          ) : null}
          {v.status !== 'blocked' ? (
            <Button title="Block" icon="block-helper" size="sm" variant="light" full={false} onPress={() => onStatus(v.id, 'blocked')} style={styles.actBtn} />
          ) : null}
      </Row>
    </Card>
  ),
);

const RiderRow = memo(
  ({ r, onPress, onStatus }: { r: Rider; onPress: (r: Rider) => void; onStatus: (id: string, s: Status) => void }) => (
    <Card onPress={() => onPress(r)} style={styles.card}>
      <Row>
        <View>
          <Avatar name={r.name} size={48} color={r.avatarColor} />
          <View style={[styles.onlineDot, { backgroundColor: r.online && r.status === 'approved' ? colors.success : colors.muted }]} />
        </View>
        <View style={styles.body}>
          <AppText variant="title" numberOfLines={1}>
            {r.name}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
            {r.vehicle} · {r.vehicleNo} · {r.area}
          </AppText>
          <Row style={styles.metaRow}>
            <RatingBadge value={r.rating} />
            <AppText variant="small" color={colors.textSecondary} style={styles.metaText}>
              {r.totalDeliveries.toLocaleString('en-IN')} deliveries · {r.online ? 'Online' : 'Offline'}
            </AppText>
          </Row>
        </View>
        <StatusBadge s={r.status} />
      </Row>
      <Row style={styles.actions}>
        {r.status !== 'approved' ? (
          <Button title="Approve" icon="check" size="sm" variant="success" full={false} onPress={() => onStatus(r.id, 'approved')} style={styles.actBtn} />
        ) : null}
        {r.status !== 'blocked' ? (
          <Button title="Block" icon="block-helper" size="sm" variant="light" full={false} onPress={() => onStatus(r.id, 'blocked')} style={styles.actBtn} />
        ) : null}
      </Row>
    </Card>
  ),
);

// ---------------------------------------------------------------- detail sheets
function DocRow({ label, value, ok = true }: { label: string; value: string; ok?: boolean }) {
  return (
    <Row between style={styles.doc}>
      <Row style={styles.flex}>
        <Icon name="file-document-outline" size={18} color={colors.textSecondary} />
        <AppText variant="body" color={colors.textSecondary} style={styles.metaText}>
          {label}
        </AppText>
      </Row>
      <AppText variant="caption" weight="semibold" style={styles.docVal} numberOfLines={1}>
        {value}
      </AppText>
      <Icon name={ok ? 'check-decagram' : 'clock-outline'} size={18} color={ok ? colors.success : colors.warning} style={styles.docIcon} />
    </Row>
  );
}

function RiderSheetBody({ r }: { r: Rider }) {
  const wallet = useAppSelector(s => selectRiderWallet(s, r.id));
  const verified = r.status !== 'pending';
  return (
    <>
      <Row>
        <Avatar name={r.name} size={56} color={r.avatarColor} />
        <View style={styles.body}>
          <AppText variant="h3">{r.name}</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {r.id} · {r.phoneMasked} · Joined {formatDate(r.joinedAt)}
          </AppText>
        </View>
      </Row>
      <Divider />
      <AppText variant="small" color={colors.muted}>
        DOCUMENTS
      </AppText>
      <DocRow label="Driving licence" value={verified ? 'TS0920210045' : 'Uploaded'} ok={verified} />
      <DocRow label="Aadhaar" value="XXXX XXXX 4521" ok={verified} />
      <DocRow label="Vehicle RC" value={r.vehicleNo} ok={verified} />
      <DocRow label="Bank / UPI" value="ravi@okaxis" ok={verified} />
      <Divider />
      <AppText variant="small" color={colors.muted}>
        WALLET (since last payout)
      </AppText>
      <KV k="Earnings" v={formatINR(wallet.earnings)} />
      <KV k="COD cash held" v={formatINR(wallet.codHeld)} color={wallet.codHeld > 1000 ? colors.danger : undefined} />
      <KV k={wallet.net >= 0 ? 'AnniGo owes rider' : 'Rider owes AnniGo'} v={formatINR(Math.abs(wallet.net))} bold color={wallet.net >= 0 ? colors.success : colors.danger} />
    </>
  );
}

function VendorSheetBody({ v, store }: { v: Vendor; store?: Store }) {
  const verified = v.status !== 'pending';
  return (
    <>
      <Row>
        <EmojiTile emoji={store?.emoji ?? '🏬'} size={56} bg={store?.color} />
        <View style={styles.body}>
          <AppText variant="h3">{v.businessName}</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {v.id} · {v.ownerName} · {v.phoneMasked}
          </AppText>
        </View>
      </Row>
      <Divider />
      <KV k="Category" v={CATEGORY_LABEL[v.category]} />
      <KV k="Address" v={store?.address ?? v.area} />
      <KV k="Store status" v={store?.isOpen ? 'Open' : 'Closed'} color={store?.isOpen ? colors.success : colors.danger} />
      <KV k="Joined" v={formatDate(v.joinedAt)} />
      <Divider />
      <AppText variant="small" color={colors.muted}>
        DOCUMENTS
      </AppText>
      <DocRow label="GSTIN" value={v.gstin ?? '—'} ok={verified} />
      {v.category === 'food' ? <DocRow label="FSSAI licence" value={v.fssai ?? '—'} ok={verified} /> : null}
      <DocRow label="Bank account" value="XXXXXX4421 · HDFC" ok={verified} />
      <DocRow label="Owner PAN" value="ABCPX1234X" ok={verified} />
    </>
  );
}

// ---------------------------------------------------------------- screen
export default function AdminPartners() {
  const dispatch = useAppDispatch();
  const vendors = useAppSelector(s => s.partners.vendors);
  const riders = useAppSelector(s => s.partners.riders);
  const stores = useAppSelector(s => s.partners.stores);
  const orderCounts = useAppSelector(selectOrderCountByVendor);
  const [tab, setTab] = useState<'vendors' | 'riders'>('vendors');
  const [filter, setFilter] = useState<'all' | 'online' | 'pending' | 'blocked'>('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<{ kind: 'vendor'; v: Vendor } | { kind: 'rider'; r: Rider } | null>(null);

  const storeById = useMemo(() => Object.fromEntries(stores.map(s => [s.id, s])), [stores]);
  const needle = q.trim().toLowerCase();

  const vendorData = useMemo(
    () =>
      vendors.filter(
        v =>
          (filter === 'all' || (filter === 'online' ? storeById[v.storeId]?.isOpen : v.status === filter)) &&
          (!needle || v.businessName.toLowerCase().includes(needle) || v.ownerName.toLowerCase().includes(needle) || v.id.toLowerCase().includes(needle)),
      ),
    [vendors, filter, needle, storeById],
  );
  const riderData = useMemo(
    () =>
      riders.filter(
        r =>
          (filter === 'all' || (filter === 'online' ? r.online : r.status === filter)) &&
          (!needle || r.name.toLowerCase().includes(needle) || r.id.toLowerCase().includes(needle)),
      ),
    [riders, filter, needle],
  );

  const onVendorStatus = useCallback((id: string, s: Status) => dispatch(setVendorStatus({ vendorId: id, status: s })), [dispatch]);
  const onRiderStatus = useCallback((id: string, s: Status) => dispatch(setRiderStatus({ riderId: id, status: s })), [dispatch]);
  const openVendor = useCallback((v: Vendor) => setSel({ kind: 'vendor', v }), []);
  const openRider = useCallback((r: Rider) => setSel({ kind: 'rider', r }), []);

  const pendingV = vendors.filter(v => v.status === 'pending').length;
  const pendingR = riders.filter(r => r.status === 'pending').length;
  const onlineR = riders.filter(r => r.online && r.status === 'approved').length;

  // keep sheet data fresh after approve/block
  const selVendor = sel?.kind === 'vendor' ? vendors.find(v => v.id === sel.v.id) : undefined;
  const selRider = sel?.kind === 'rider' ? riders.find(r => r.id === sel.r.id) : undefined;

  return (
    <Screen>
      <Header title="Partners" subtitle={`${vendors.length} vendors · ${riders.length} riders · ${onlineR} online`} back={false} />
      <View>
        <Segmented
          value={tab}
          onChange={k => {
            setTab(k);
            setFilter('all');
          }}
          options={[
            { key: 'vendors', label: 'Vendors', icon: 'storefront-outline', count: pendingV || undefined },
            { key: 'riders', label: 'Delivery partners', icon: 'moped-outline', count: pendingR || undefined },
          ]}
        />
      </View>
      <View style={styles.search}>
        <Input icon="magnify" placeholder={tab === 'vendors' ? 'Search store, owner or ID' : 'Search rider name or ID'} value={q} onChangeText={setQ} containerStyle={styles.noMb} />
      </View>
      <Row style={styles.filters}>
        {(['all', 'online', 'pending', 'blocked'] as const).map(f => (
          <Chip key={f} label={f === 'all' ? 'All' : f === 'online' ? (tab === 'vendors' ? 'Open now' : 'Online') : f[0].toUpperCase() + f.slice(1)} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </Row>
      {tab === 'vendors' ? (
        <FlatList
          data={vendorData}
          keyExtractor={v => v.id}
          renderItem={({ item }) => (
            <VendorRow v={item} store={storeById[item.storeId]} orders={orderCounts[item.id] ?? 0} onPress={openVendor} onStatus={onVendorStatus} />
          )}
          contentContainerStyle={styles.list}
          initialNumToRender={8}
          removeClippedSubviews
          ListEmptyComponent={<EmptyState emoji="🏬" title="No vendors" message="Nothing matches this filter." />}
        />
      ) : (
        <FlatList
          data={riderData}
          keyExtractor={r => r.id}
          renderItem={({ item }) => <RiderRow r={item} onPress={openRider} onStatus={onRiderStatus} />}
          contentContainerStyle={styles.list}
          initialNumToRender={8}
          removeClippedSubviews
          ListEmptyComponent={<EmptyState emoji="🛵" title="No riders" message="Nothing matches this filter." />}
        />
      )}

      <Sheet visible={!!sel} onClose={() => setSel(null)} title={sel?.kind === 'rider' ? 'Delivery partner' : 'Vendor'}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {selRider ? <RiderSheetBody r={selRider} /> : null}
          {selVendor ? <VendorSheetBody v={selVendor} store={storeById[selVendor.storeId]} /> : null}
        </ScrollView>
        <Pressable onPress={() => setSel(null)} style={styles.sheetClose}>
          <AppText variant="title" color={colors.primary} align="center">
            Close
          </AppText>
        </Pressable>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  search: { paddingHorizontal: layout.hPad },
  noMb: { marginBottom: 0 },
  filters: { paddingHorizontal: layout.hPad, paddingVertical: 10 },
  list: { paddingHorizontal: layout.hPad, paddingBottom: 32 },
  card: { marginBottom: 12 },
  body: { flex: 1, marginHorizontal: 12 },
  metaRow: { marginTop: 4 },
  metaText: { marginLeft: 6 },
  actions: { marginTop: 12, justifyContent: 'flex-end', gap: 8 },
  actBtn: { minWidth: 100 },
  onlineDot: { position: 'absolute', right: 0, bottom: 0, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: colors.white },
  doc: { marginVertical: 6 },
  docVal: { maxWidth: '45%' },
  docIcon: { marginLeft: 6 },
  sheetClose: { paddingVertical: 14, marginTop: 8 },
});
