import { useNavigation } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { AppText, EmptyState, Screen, Segmented } from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { isActiveOrder, selectCustomerOrders } from '../../store/selectors';
import { addItem, clearCart } from '../../store/slices/cartSlice';
import { customerPrice } from '../../services/pricing';
import { colors, layout } from '../../theme';
import { Order } from '../../types';
import { OrderCard } from './parts';

type Tab = 'active' | 'past';

export default function CustomerOrders() {
  const nav = useNavigation<any>();
  const dispatch = useAppDispatch();
  const orders = useAppSelector(selectCustomerOrders);
  const stores = useAppSelector(s => s.partners.stores);
  const products = useAppSelector(s => s.partners.products);
  const pricing = useAppSelector(s => s.settings.pricing);
  const [tab, setTab] = useState<Tab>('active');

  const { active, past } = useMemo(
    () => ({ active: orders.filter(isActiveOrder), past: orders.filter(o => !isActiveOrder(o)) }),
    [orders],
  );
  const data = tab === 'active' ? active : past;

  const open = useCallback((o: Order) => nav.navigate('OrderTracking', { orderId: o.id }), [nav]);
  const rate = useCallback((o: Order) => nav.navigate('RateOrder', { orderId: o.id }), [nav]);

  const reorder = useCallback(
    (o: Order) => {
      const store = stores.find(s => s.id === o.storeId);
      if (!store?.isOpen) {
        Alert.alert('Store closed', `${o.storeName} is not accepting orders right now.`);
        return;
      }
      dispatch(clearCart());
      let skipped = 0;
      for (const i of o.items) {
        const p = products.find(x => x.id === i.productId);
        if (!p || !p.inStock) {
          skipped++;
          continue;
        }
        // current price (vendor may have changed it since)
        const price = customerPrice(p.vendorPrice, pricing);
        for (let n = 0; n < i.qty; n++) {
          dispatch(addItem({
            productId: p.id, storeId: p.storeId, name: p.name, emoji: p.emoji, vendorPrice: p.vendorPrice, price,
            size: i.size, veg: p.veg, unit: p.unit,
          }));
        }
      }
      if (skipped) Alert.alert('Some items unavailable', `${skipped} item(s) are out of stock and were not added.`);
      nav.navigate('Cart');
    },
    [stores, products, pricing, dispatch, nav],
  );

  return (
    <Screen>
      <View style={styles.head}>
        <AppText variant="h2">Your orders</AppText>
        <AppText variant="caption" color={colors.textSecondary}>
          Track live orders and reorder favourites
        </AppText>
      </View>
      <View>
        <Segmented<Tab>
          options={[
            { key: 'active', label: 'Active', icon: 'progress-clock', count: active.length },
            { key: 'past', label: 'Past orders', icon: 'history', count: past.length },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>
      <FlatList
        data={data}
        keyExtractor={o => o.id}
        renderItem={({ item }) => (
          <OrderCard order={item} onPress={open} onReorder={reorder} onRate={rate} />
        )}
        contentContainerStyle={[styles.list, data.length === 0 && styles.flexGrow]}
        initialNumToRender={6}
        windowSize={7}
        removeClippedSubviews
        ListEmptyComponent={
          tab === 'active' ? (
            <EmptyState
              emoji="🛵"
              title="No active orders"
              message="Hungry or need something? Your live orders will show up here."
              action="Order now"
              onAction={() => nav.navigate('Home')}
            />
          ) : (
            <EmptyState emoji="🧾" title="No past orders yet" message="Your order history will appear here." />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: layout.hPad, paddingTop: 12 },
  list: { paddingTop: 4, paddingBottom: 24 },
  flexGrow: { flexGrow: 1 },
});
