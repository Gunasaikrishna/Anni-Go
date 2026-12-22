/**
 * Composite actions (thunks). Each one maps 1:1 to a backend call you will add later —
 * call the API first, then dispatch the same reducers with the server response.
 */
import { computePricing } from '../services/pricing';
import { Order, PaymentMethod } from '../types';
import { AppThunk } from './index';
import { logout } from './slices/authSlice';
import { clearCart } from './slices/cartSlice';
import {
  markDelivered, placeOrder, rateOrder, resetOrders,
} from './slices/ordersSlice';
import {
  addWalletTxn, incrementRiderDeliveries, rateRider, rateStore, resetPartners,
} from './slices/partnersSlice';
import { resetPricing, setDemoAutopilot } from './slices/settingsSlice';

const newOrderId = () => 'AG' + String(Date.now()).slice(-6);

/** POST /orders  — returns the created order id */
export const checkout =
  (method: PaymentMethod, razorpayPaymentId?: string): AppThunk<string | undefined> =>
  (dispatch, getState) => {
    const { cart, auth, partners, settings } = getState();
    const store = partners.stores.find(s => s.id === cart.storeId);
    const user = auth.user;
    if (!store || !user || cart.items.length === 0) return;
    const address =
      user.addresses?.find(a => a.id === auth.selectedAddressId) ?? user.addresses?.[0];
    if (!address) return;

    const pricing = computePricing(cart.items, store.distanceKm, method, settings.pricing);
    const order: Order = {
      id: newOrderId(),
      createdAt: Date.now(),
      customerId: user.id,
      customerName: user.name,
      customerPhoneMasked: maskPhone(user.phone ?? ''),
      address,
      storeId: store.id,
      storeName: store.name,
      storeEmoji: store.emoji,
      storeArea: store.area,
      vendorId: store.vendorId,
      category: store.category,
      items: cart.items.map(i => ({
        productId: i.productId, name: i.name, emoji: i.emoji, qty: i.qty, price: i.price,
        vendorPrice: i.vendorPrice, size: i.size, veg: i.veg, unit: i.unit,
      })),
      pricing,
      paymentMethod: method,
      paymentStatus: method === 'razorpay' ? 'paid' : 'pending',
      razorpayPaymentId,
      status: 'placed',
      timeline: [{ status: 'placed', at: Date.now() }],
      dispatch: { state: 'idle', declinedBy: [], attempts: 0 },
      distanceKm: store.distanceKm,
      deliveryOtp: String(Math.floor(1000 + Math.random() * 9000)),
      instructions: cart.instructions || undefined,
    };
    dispatch(placeOrder(order));
    dispatch(clearCart());
    return order.id;
  };

/** POST /rider/orders/:id/deliver  — credits rider payout and records COD cash. */
export const completeDelivery =
  (orderId: string): AppThunk =>
  (dispatch, getState) => {
    const o = getState().orders.list.find(x => x.id === orderId);
    if (!o || !o.riderId || o.status !== 'picked_up') return;
    dispatch(markDelivered({ id: orderId, cashCollected: o.paymentMethod === 'cod' }));
    dispatch(incrementRiderDeliveries(o.riderId));
    dispatch(addWalletTxn({ riderId: o.riderId, type: 'earning', amount: o.pricing.riderPayout, orderId }));
    if (o.paymentMethod === 'cod') {
      dispatch(addWalletTxn({ riderId: o.riderId, type: 'cod_collected', amount: o.pricing.total, orderId }));
    }
  };

/** POST /orders/:id/rating */
export const submitRating =
  (orderId: string, storeStars: number, riderStars: number, comment?: string): AppThunk =>
  (dispatch, getState) => {
    const o = getState().orders.list.find(x => x.id === orderId);
    if (!o) return;
    dispatch(rateOrder({ id: orderId, rating: { store: storeStars, rider: riderStars, comment, at: Date.now() } }));
    dispatch(rateStore({ storeId: o.storeId, stars: storeStars }));
    if (o.riderId) dispatch(rateRider({ riderId: o.riderId, stars: riderStars }));
  };

/** POST /rider/wallet/deposit — rider paid COD cash back via the AnniGo UPI QR */
export const depositCod =
  (riderId: string, amount: number, utr: string): AppThunk =>
  dispatch => {
    dispatch(addWalletTxn({ riderId, type: 'cod_deposit', amount, note: 'UPI ref ' + utr }));
  };

export const signOut = (): AppThunk => dispatch => {
  dispatch(logout());
};

/** Demo only: restore every sample list */
export const resetDemoData = (): AppThunk => dispatch => {
  dispatch(resetOrders());
  dispatch(resetPartners());
  dispatch(resetPricing());
  dispatch(setDemoAutopilot(false));
  dispatch(clearCart());
};

export const maskPhone = (p: string) => {
  const d = p.replace(/\D/g, '').slice(-10);
  if (d.length < 4) return '+91 xxxxxxxxxx';
  return `+91 ${d.slice(0, 2)}xxxxxx${d.slice(-2)}`;
};
