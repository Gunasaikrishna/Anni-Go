import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { SEED_ORDERS } from '../../data/orders';
import { Order, OrderStatus, Rating } from '../../types';

export interface OrdersState {
  list: Order[]; // newest first
}

const initialState: OrdersState = { list: SEED_ORDERS };

const find = (s: OrdersState, id: string) => s.list.find(o => o.id === id);
const push = (o: Order, status: OrderStatus, note?: string) => {
  o.status = status;
  o.timeline.push({ status, at: Date.now(), note });
};

/**
 * Order lifecycle (mirrors what the backend will own):
 *   placed -> accepted (vendor) -> packed (vendor "Packing completed", dispatch starts)
 *   -> rider_assigned (a rider accepts) -> picked_up (out for delivery) -> delivered
 *   placed -> rejected (vendor)   |   placed/accepted -> cancelled (customer/admin)
 */
const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    placeOrder(state, a: PayloadAction<Order>) {
      state.list.unshift(a.payload);
    },
    vendorAccept(state, a: PayloadAction<string>) {
      const o = find(state, a.payload);
      if (o && o.status === 'placed') push(o, 'accepted');
    },
    vendorReject(state, a: PayloadAction<{ id: string; reason: string }>) {
      const o = find(state, a.payload.id);
      if (!o || o.status !== 'placed') return;
      o.cancelReason = a.payload.reason;
      if (o.paymentStatus === 'paid') o.paymentStatus = 'refunded';
      push(o, 'rejected', a.payload.reason);
    },
    /** Vendor clicked "Packing completed" — start looking for a delivery partner. */
    markPacked(state, a: PayloadAction<string>) {
      const o = find(state, a.payload);
      if (!o || o.status !== 'accepted') return;
      push(o, 'packed');
      o.dispatch = { state: 'searching', declinedBy: [], attempts: 0 };
    },
    offerToRider(state, a: PayloadAction<{ id: string; riderId: string }>) {
      const o = find(state, a.payload.id);
      if (!o || o.status !== 'packed') return;
      o.dispatch.state = 'offered';
      o.dispatch.offeredTo = a.payload.riderId;
      o.dispatch.offeredAt = Date.now();
      o.dispatch.attempts += 1;
    },
    noRidersAvailable(state, a: PayloadAction<string>) {
      const o = find(state, a.payload);
      if (!o || o.status !== 'packed') return;
      o.dispatch.state = 'no_riders';
      o.dispatch.offeredTo = undefined;
    },
    /** retry dispatch (vendor taps "Retry" or engine retries after cool-down) */
    restartDispatch(state, a: PayloadAction<string>) {
      const o = find(state, a.payload);
      if (!o || o.status !== 'packed') return;
      o.dispatch = { state: 'searching', declinedBy: [], attempts: o.dispatch.attempts };
    },
    riderDecline(state, a: PayloadAction<{ id: string; riderId: string }>) {
      const o = find(state, a.payload.id);
      if (!o || o.dispatch.offeredTo !== a.payload.riderId || o.status !== 'packed') return;
      o.dispatch.declinedBy.push(a.payload.riderId);
      o.dispatch.offeredTo = undefined;
      o.dispatch.state = 'searching'; // engine picks the next nearest rider automatically
    },
    riderAccept(state, a: PayloadAction<{ id: string; riderId: string }>) {
      const o = find(state, a.payload.id);
      if (!o || o.dispatch.offeredTo !== a.payload.riderId || o.status !== 'packed') return;
      o.riderId = a.payload.riderId;
      o.dispatch.state = 'assigned';
      push(o, 'rider_assigned');
    },
    /** Rider (or vendor on hand-over) confirms pickup -> Out for delivery */
    markPickedUp(state, a: PayloadAction<string>) {
      const o = find(state, a.payload);
      if (o && o.status === 'rider_assigned') push(o, 'picked_up');
    },
    markDelivered(state, a: PayloadAction<{ id: string; cashCollected?: boolean }>) {
      const o = find(state, a.payload.id);
      if (!o || o.status !== 'picked_up') return;
      if (o.paymentMethod === 'cod') o.paymentStatus = 'collected';
      push(o, 'delivered');
    },
    cancelOrder(state, a: PayloadAction<{ id: string; reason: string }>) {
      const o = find(state, a.payload.id);
      if (!o || !['placed', 'accepted'].includes(o.status)) return;
      o.cancelReason = a.payload.reason;
      if (o.paymentStatus === 'paid') o.paymentStatus = 'refunded';
      push(o, 'cancelled', a.payload.reason);
    },
    rateOrder(state, a: PayloadAction<{ id: string; rating: Rating }>) {
      const o = find(state, a.payload.id);
      if (o) o.rating = a.payload.rating;
    },
    resetOrders() {
      return initialState;
    },
  },
});

export const {
  placeOrder, vendorAccept, vendorReject, markPacked, offerToRider, noRidersAvailable,
  restartDispatch, riderDecline, riderAccept, markPickedUp, markDelivered, cancelOrder,
  rateOrder, resetOrders,
} = ordersSlice.actions;
export default ordersSlice.reducer;
