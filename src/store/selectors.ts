import { createSelector } from '@reduxjs/toolkit';
import { RootState } from './index';
import { Category, Order } from '../types';

const ACTIVE: Order['status'][] = ['placed', 'accepted', 'packed', 'rider_assigned', 'picked_up'];
export const isActiveOrder = (o: Order) => ACTIVE.includes(o.status);

export const selectUser = (s: RootState) => s.auth.user;
export const selectOrders = (s: RootState) => s.orders.list;
export const selectStores = (s: RootState) => s.partners.stores;
export const selectProducts = (s: RootState) => s.partners.products;
export const selectRiders = (s: RootState) => s.partners.riders;
export const selectPricing = (s: RootState) => s.settings.pricing;
export const selectCart = (s: RootState) => s.cart;

export const selectStoresByCategory = createSelector(
  [selectStores, (_: RootState, c: Category) => c],
  (stores, c) => stores.filter(s => s.category === c),
);

export const selectProductsByStore = createSelector(
  [selectProducts, (_: RootState, storeId: string) => storeId],
  (products, storeId) => products.filter(p => p.storeId === storeId),
);

export const selectOrderById = (s: RootState, id: string) => s.orders.list.find(o => o.id === id);

export const selectCustomerOrders = createSelector([selectOrders, selectUser], (orders, user) =>
  user?.role === 'customer' ? orders.filter(o => o.customerId === user.id) : [],
);

export const selectVendorOrders = createSelector([selectOrders, selectUser], (orders, user) =>
  user?.role === 'vendor' ? orders.filter(o => o.vendorId === user.id) : [],
);

export const selectRiderOrders = createSelector([selectOrders, selectUser], (orders, user) =>
  user?.role === 'rider' ? orders.filter(o => o.riderId === user.id) : [],
);

/** Orders currently being offered to the logged-in rider (accept / decline popup) */
export const selectRiderOffers = createSelector([selectOrders, selectUser], (orders, user) =>
  user?.role === 'rider'
    ? orders.filter(o => o.status === 'packed' && o.dispatch.state === 'offered' && o.dispatch.offeredTo === user.id)
    : [],
);

export const selectCartTotals = createSelector([selectCart], cart => ({
  count: cart.items.reduce((a, i) => a + i.qty, 0),
  itemTotal: cart.items.reduce((a, i) => a + i.price * i.qty, 0),
}));

export const selectRiderWallet = createSelector(
  [(s: RootState) => s.partners.wallet, (_: RootState, riderId: string) => riderId],
  (wallet, riderId) => {
    const txns = wallet.filter(w => w.riderId === riderId);
    let earnings = 0; // owed to rider since last payout
    let codHeld = 0; // cash rider holds that belongs to AnniGo
    for (const t of txns) {
      if (t.type === 'earning' || t.type === 'incentive') earnings += t.amount;
      if (t.type === 'payout') earnings -= t.amount;
      if (t.type === 'cod_collected') codHeld += t.amount;
      if (t.type === 'cod_deposit') codHeld -= t.amount;
    }
    return { txns, earnings, codHeld, net: earnings - codHeld };
  },
);
