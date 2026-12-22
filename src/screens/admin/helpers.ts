import { createSelector } from '@reduxjs/toolkit';
import { useWindowDimensions } from 'react-native';
import { RootState } from '../../store';
import { Category, Order } from '../../types';

export const LIVE_STATUSES: Order['status'][] = ['placed', 'accepted', 'packed', 'rider_assigned', 'picked_up'];
export const isLive = (o: Order) => LIVE_STATUSES.includes(o.status);

export const CATEGORY_COLORS: Record<Category, string> = {
  food: '#0D4F3C',
  grocery: '#FFB020',
  fashion: '#7C3AED',
};

export const CATEGORY_LABEL: Record<Category, string> = { food: 'Food', grocery: 'Grocery', fashion: 'Fashion' };

const startOfDay = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};
export const WEEK_MS = 7 * 86400000;

const selectOrders = (s: RootState) => s.orders.list;

export const selectTodayStats = createSelector([selectOrders], orders => {
  const from = startOfDay();
  const today = orders.filter(o => o.createdAt >= from);
  const valid = today.filter(o => o.status !== 'cancelled' && o.status !== 'rejected');
  return {
    orders: today.length,
    gmv: valid.reduce((a, o) => a + o.pricing.total, 0),
    profit: valid.reduce((a, o) => a + o.pricing.platformProfit, 0),
    live: orders.filter(isLive).length,
  };
});

/** delivered orders in the last 7 days — added on top of the historical sample P&L */
export const selectWeekLive = createSelector([selectOrders], orders => {
  const from = Date.now() - WEEK_MS;
  const delivered = orders.filter(o => o.createdAt >= from && o.status === 'delivered');
  const sum = (k: keyof Order['pricing']) => delivered.reduce((a, o) => a + (o.pricing[k] as number), 0);
  return {
    count: delivered.length,
    gmv: sum('total'),
    markup: sum('markup'),
    commission: sum('vendorCommission'),
    delivery: sum('deliveryFee'),
    platform: sum('platformFee'),
    discount: sum('discount'),
    rider: sum('riderPayout'),
    gateway: sum('gatewayFee'),
  };
});

export const selectOrderCountByVendor = createSelector([selectOrders], orders => {
  const m: Record<string, number> = {};
  for (const o of orders) m[o.vendorId] = (m[o.vendorId] ?? 0) + 1;
  return m;
});

export function useColumns(min = 2) {
  const { width } = useWindowDimensions();
  if (width >= 900) return 4;
  if (width >= 600) return 3;
  return min;
}
