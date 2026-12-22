/**
 * API layer — every screen currently reads sample data from Redux.
 * When the backend is ready:
 *   1. set API_BASE_URL
 *   2. call these functions inside the thunks in src/store/actions.ts (or RTK Query)
 *   3. dispatch the existing reducers with the server response — screens need no changes.
 */
import { store } from '../store';

export const API_BASE_URL = 'https://api.annigo.in/v1'; // TODO: your backend URL

export const ENDPOINTS = {
  // auth
  customerSendOtp: '/auth/customer/send-otp', // POST { phone }
  customerVerifyOtp: '/auth/customer/verify-otp', // POST { phone, otp } -> { token, user }
  vendorRegister: '/auth/vendor/register', // POST multipart
  vendorLogin: '/auth/vendor/login', // POST { vendorId, password }
  riderRegister: '/auth/rider/register',
  riderLogin: '/auth/rider/login', // POST { riderId, password }
  adminLogin: '/auth/admin/login',

  // customer
  stores: '/stores', // GET ?category=food&lat=&lng=
  storeProducts: (id: string) => `/stores/${id}/products`,
  createOrder: '/orders', // POST
  myOrders: '/orders/mine',
  order: (id: string) => `/orders/${id}`,
  cancelOrder: (id: string) => `/orders/${id}/cancel`,
  rateOrder: (id: string) => `/orders/${id}/rating`,
  razorpayCreate: '/payments/razorpay/order',
  razorpayVerify: '/payments/razorpay/verify',
  trackOrder: (id: string) => `/orders/${id}/track`, // websocket in production

  // vendor
  vendorOrders: '/vendor/orders',
  vendorAccept: (id: string) => `/vendor/orders/${id}/accept`,
  vendorReject: (id: string) => `/vendor/orders/${id}/reject`,
  vendorPacked: (id: string) => `/vendor/orders/${id}/packed`, // starts rider dispatch
  vendorProducts: '/vendor/products',
  vendorEarnings: '/vendor/earnings',
  vendorStoreStatus: '/vendor/store/status',

  // rider
  riderOnline: '/rider/status', // PUT { online, lat, lng }
  riderOffers: '/rider/offers',
  riderAccept: (id: string) => `/rider/orders/${id}/accept`,
  riderDecline: (id: string) => `/rider/orders/${id}/decline`,
  riderPickedUp: (id: string) => `/rider/orders/${id}/picked-up`,
  riderDelivered: (id: string) => `/rider/orders/${id}/delivered`, // { otp }
  riderLocation: '/rider/location', // POST every 5-10s while on a delivery
  riderWallet: '/rider/wallet',
  riderCodDeposit: '/rider/wallet/deposit',

  // admin
  adminDashboard: '/admin/analytics',
  adminOrders: '/admin/orders',
  adminVendors: '/admin/vendors',
  adminRiders: '/admin/riders',
  adminPayouts: '/admin/payouts',
  adminPricing: '/admin/settings/pricing',
} as const;

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; timeoutMs?: number } = {},
): Promise<T> {
  const token = store.getState().auth.token;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 15000);
  try {
    const res = await fetch(API_BASE_URL + path, {
      method: options.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(res.status, json?.message ?? 'Something went wrong');
    return json as T;
  } finally {
    clearTimeout(timer);
  }
}
