import { Category } from '../types';

/**
 * Route contract. Every screen gets `navigation` + `route` props from React Navigation;
 * screens use `useNavigation<any>()` / `route.params` with these param shapes.
 */
export type RootParams = {
  // auth
  Welcome: undefined; // AnniGo (customer app)
  PartnerWelcome: undefined; // AnniGo Partner app
  CustomerLogin: undefined;
  Otp: { phone: string };
  PartnerLogin: { role: 'vendor' | 'rider' | 'admin' };
  VendorRegister: undefined;
  RiderRegister: undefined;

  // customer
  CustomerTabs: undefined;
  Store: { storeId: string };
  Search: { category?: Category };
  Cart: undefined;
  Payment: { method: 'razorpay' };
  OrderTracking: { orderId: string; justPlaced?: boolean };
  RateOrder: { orderId: string };
  Addresses: undefined;

  // vendor
  VendorTabs: undefined;
  VendorOrderDetail: { orderId: string };
  ProductEditor: { productId?: string };

  // rider
  RiderTabs: undefined;
  RiderDelivery: { orderId: string };
  PayDues: undefined;

  // admin
  AdminTabs: undefined;
  AdminOrderDetail: { orderId: string };
  PricingSettings: undefined;
  Payouts: undefined;

  // shared
  Call: { orderId: string; peerRole: 'customer' | 'rider' | 'vendor' | 'support'; peerName: string };
};
