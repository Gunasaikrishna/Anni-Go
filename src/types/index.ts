export type Role = 'customer' | 'vendor' | 'rider' | 'admin';
export type Category = 'food' | 'grocery' | 'fashion';
export type PaymentMethod = 'razorpay' | 'cod';

export interface Address {
  id: string;
  label: string; // Home / Work / Other
  line: string;
  area: string;
  city: string;
  pincode: string;
  /** km from the centre of the demo map, used for fee calculation */
  lat?: number;
  lng?: number;
}

export interface Store {
  id: string;
  vendorId: string;
  name: string;
  category: Category;
  tags: string[]; // cuisines for food, segments for others
  rating: number;
  ratingCount: number;
  etaMins: number;
  distanceKm: number;
  area: string;
  address: string;
  emoji: string;
  color: string;
  offer?: string;
  isOpen: boolean;
  priceForTwo?: number;
  pureVeg?: boolean;
  /** remote image (backend) - UI falls back to emoji tile when missing */
  image?: string;
}

export interface Product {
  id: string;
  storeId: string;
  name: string;
  description?: string;
  /** price the vendor sets (vendor receives this) */
  vendorPrice: number;
  mrp?: number;
  section: string;
  emoji: string;
  color?: string;
  veg?: boolean;
  unit?: string; // grocery: 1 kg, 500 g
  sizes?: string[]; // fashion
  bestseller?: boolean;
  inStock: boolean;
  image?: string;
}

export interface CartItem {
  productId: string;
  storeId: string;
  name: string;
  emoji: string;
  vendorPrice: number;
  price: number; // customer price (after markup)
  qty: number;
  size?: string;
  veg?: boolean;
  unit?: string;
}

export type OrderStatus =
  | 'placed' // customer placed, waiting for vendor
  | 'accepted' // vendor accepted, preparing/packing
  | 'packed' // vendor clicked "Packing completed" -> searching rider
  | 'rider_assigned' // rider accepted, heading to store
  | 'picked_up' // out for delivery
  | 'delivered'
  | 'cancelled'
  | 'rejected';

export type DispatchState = 'idle' | 'searching' | 'offered' | 'assigned' | 'no_riders';

export interface DispatchInfo {
  state: DispatchState;
  offeredTo?: string; // rider id
  offeredAt?: number;
  declinedBy: string[];
  attempts: number;
}

export interface PriceBreakup {
  itemTotal: number; // what customer pays for items
  vendorItemTotal: number; // sum of vendor prices
  markup: number; // platform margin added on top of vendor price
  vendorCommission: number; // % cut from vendor (0 at launch)
  vendorPayout: number; // vendorItemTotal - vendorCommission
  deliveryFee: number;
  platformFee: number;
  discount: number;
  total: number; // grand total customer pays
  riderPayout: number;
  gatewayFee: number; // Razorpay fee (online only)
  platformProfit: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  emoji: string;
  qty: number;
  price: number;
  vendorPrice: number;
  size?: string;
  veg?: boolean;
  unit?: string;
}

export interface TimelineEntry {
  status: OrderStatus;
  at: number;
  note?: string;
}

export interface Rating {
  store: number;
  rider: number;
  comment?: string;
  at: number;
}

export interface Order {
  id: string;
  createdAt: number;
  customerId: string;
  customerName: string;
  /** real number stays on the server - UI only ever shows masked number */
  customerPhoneMasked: string;
  address: Address;
  storeId: string;
  storeName: string;
  storeEmoji: string;
  storeArea: string;
  vendorId: string;
  category: Category;
  items: OrderItem[];
  pricing: PriceBreakup;
  paymentMethod: PaymentMethod;
  paymentStatus: 'paid' | 'pending' | 'collected' | 'refunded';
  razorpayPaymentId?: string;
  status: OrderStatus;
  timeline: TimelineEntry[];
  riderId?: string;
  dispatch: DispatchInfo;
  distanceKm: number;
  deliveryOtp: string;
  instructions?: string;
  rating?: Rating;
  cancelReason?: string;
}

export interface Rider {
  id: string;
  name: string;
  phoneMasked: string;
  vehicle: 'Bike' | 'Scooter' | 'Cycle' | 'EV';
  vehicleNo: string;
  rating: number;
  online: boolean;
  /** distance from a typical store, used to pick nearest rider */
  distanceKm: number;
  area: string;
  avatarColor: string;
  totalDeliveries: number;
  joinedAt: number;
  status: 'approved' | 'pending' | 'blocked';
  /** DEMO ONLY — real passwords are hashed on the server, never stored in the app */
  demoPassword?: string;
  dlNumber?: string;
  upi?: string;
}

export interface Vendor {
  id: string;
  storeId: string;
  businessName: string;
  ownerName: string;
  phoneMasked: string;
  category: Category;
  area: string;
  gstin?: string;
  fssai?: string;
  status: 'approved' | 'pending' | 'blocked';
  joinedAt: number;
  /** DEMO ONLY — real passwords are hashed on the server, never stored in the app */
  demoPassword?: string;
  bankMasked?: string;
}

export type WalletTxnType =
  | 'earning' // delivery payout credited
  | 'cod_collected' // cash collected from customer (owed to AnniGo)
  | 'cod_deposit' // rider paid cash back to AnniGo via QR
  | 'payout' // weekly payout sent to rider bank
  | 'incentive';

export interface WalletTxn {
  id: string;
  riderId: string;
  type: WalletTxnType;
  amount: number;
  orderId?: string;
  at: number;
  note?: string;
}

export interface PricingSettings {
  markupPct: number; // added on top of vendor price
  vendorCommissionPct: number; // cut from vendor price
  deliveryBaseFee: number;
  deliveryBaseKm: number;
  deliveryPerKm: number;
  freeDeliveryAbove: number;
  platformFee: number;
  riderBasePay: number;
  riderPerKm: number;
  gatewayPct: number; // Razorpay ~2%
  codEnabled: boolean;
  codLimit: number;
}

export interface AuthUser {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  role: Role;
  storeId?: string; // vendors
  addresses?: Address[];
}
