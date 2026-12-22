import { Order, OrderStatus, PaymentMethod } from '../types';
import { DEFAULT_PRICING, computePricing } from '../services/pricing';
import { PRODUCTS, STORES } from './catalog';
import { DEMO_ADDRESSES } from './people';

/** SAMPLE DATA — past orders, replace with GET /orders (role-scoped on the server). */

const MIN = 60000;
const DAY = 86400000;
const now = Date.now();

type Seed = {
  id: string; storeId: string; items: [string, number][]; daysAgo: number; status: OrderStatus;
  method: PaymentMethod; riderId?: string; customer?: string; area?: string; rated?: [number, number];
  minsAgo?: number;
};

const SEEDS: Seed[] = [
  { id: 'AG10031', storeId: 's1', items: [['p101', 2], ['p108', 2]], daysAgo: 0, minsAgo: 6, status: 'placed', method: 'razorpay', customer: 'Anil Varma', area: 'Kondapur' },
  { id: 'AG10030', storeId: 's1', items: [['p104', 1], ['p105', 1]], daysAgo: 0, minsAgo: 18, status: 'accepted', method: 'cod', customer: 'Divya S', area: 'Madhapur' },
  { id: 'AG10029', storeId: 'g1', items: [['p701', 2], ['p705', 4], ['p706', 1]], daysAgo: 0, minsAgo: 9, status: 'placed', method: 'razorpay', customer: 'Karthik M', area: 'Hitech City' },
  { id: 'AG10028', storeId: 'f1', items: [['p1101', 1], ['p1106', 1]], daysAgo: 0, minsAgo: 40, status: 'rider_assigned', method: 'razorpay', riderId: 'RID2003', customer: 'Neha Jain', area: 'Ameerpet' },
  { id: 'AG10027', storeId: 's3', items: [['p301', 1], ['p304', 1]], daysAgo: 0, minsAgo: 55, status: 'picked_up', method: 'cod', riderId: 'RID2002', customer: 'Rohit K', area: 'Gachibowli' },
  { id: 'AG10021', storeId: 's1', items: [['p102', 1], ['p105', 1]], daysAgo: 1, status: 'delivered', method: 'cod', riderId: 'RID2001', rated: [5, 5] },
  { id: 'AG10018', storeId: 'g1', items: [['p708', 1], ['p709', 1], ['p710', 1]], daysAgo: 2, status: 'delivered', method: 'razorpay', riderId: 'RID2001', rated: [4, 5] },
  { id: 'AG10015', storeId: 'f2', items: [['p1203', 1]], daysAgo: 3, status: 'delivered', method: 'razorpay', riderId: 'RID2003' },
  { id: 'AG10012', storeId: 's2', items: [['p201', 2], ['p204', 1], ['p207', 2]], daysAgo: 3, status: 'delivered', method: 'cod', riderId: 'RID2001', rated: [4, 4] },
  { id: 'AG10009', storeId: 's4', items: [['p402', 2], ['p404', 1]], daysAgo: 5, status: 'cancelled', method: 'razorpay' },
  { id: 'AG10006', storeId: 'g2', items: [['p801', 2], ['p803', 1]], daysAgo: 6, status: 'delivered', method: 'razorpay', riderId: 'RID2004', rated: [5, 4] },
];

const FLOW: OrderStatus[] = ['placed', 'accepted', 'packed', 'rider_assigned', 'picked_up', 'delivered'];

function build(seed: Seed): Order {
  const store = STORES.find(s => s.id === seed.storeId)!;
  const items = seed.items.map(([pid, qty]) => {
    const p = PRODUCTS.find(x => x.id === pid)!;
    return {
      productId: p.id, name: p.name, emoji: p.emoji, qty, vendorPrice: p.vendorPrice,
      price: Math.round(p.vendorPrice * (1 + DEFAULT_PRICING.markupPct / 100)), veg: p.veg, unit: p.unit,
      size: p.sizes?.[1],
    };
  });
  const createdAt = now - seed.daysAgo * DAY - (seed.minsAgo ?? 120) * MIN;
  const pricing = computePricing(items, store.distanceKm, seed.method, DEFAULT_PRICING);
  const reached = seed.status === 'cancelled' ? ['placed'] : FLOW.slice(0, FLOW.indexOf(seed.status) + 1);
  const timeline = reached.map((st, i) => ({ status: st as OrderStatus, at: createdAt + i * 6 * MIN }));
  if (seed.status === 'cancelled') timeline.push({ status: 'cancelled', at: createdAt + 3 * MIN });
  const addr = seed.customer
    ? { ...DEMO_ADDRESSES[0], id: 'x' + seed.id, area: seed.area ?? 'Madhapur', line: 'H.No 8-2-' + seed.id.slice(-3) + ', Lane 4' }
    : DEMO_ADDRESSES[0];
  return {
    id: seed.id,
    createdAt,
    customerId: seed.customer ? 'CUS' + seed.id : 'CUS9001',
    customerName: seed.customer ?? 'Rahul Verma',
    customerPhoneMasked: '+91 9xxxxxxx' + seed.id.slice(-2),
    address: addr,
    storeId: store.id,
    storeName: store.name,
    storeEmoji: store.emoji,
    storeArea: store.area,
    vendorId: store.vendorId,
    category: store.category,
    items,
    pricing,
    paymentMethod: seed.method,
    paymentStatus:
      seed.status === 'cancelled' ? (seed.method === 'razorpay' ? 'refunded' : 'pending')
      : seed.method === 'razorpay' ? 'paid'
      : seed.status === 'delivered' ? 'collected' : 'pending',
    razorpayPaymentId: seed.method === 'razorpay' ? 'pay_' + seed.id.toLowerCase() + 'Xy' : undefined,
    status: seed.status,
    timeline,
    riderId: seed.riderId,
    dispatch: {
      state: seed.riderId ? 'assigned' : 'idle',
      offeredTo: seed.riderId,
      declinedBy: [],
      attempts: seed.riderId ? 1 : 0,
    },
    distanceKm: store.distanceKm,
    deliveryOtp: String(1000 + (parseInt(seed.id.slice(-3), 10) * 37) % 9000),
    rating: seed.rated ? { store: seed.rated[0], rider: seed.rated[1], at: createdAt + 50 * MIN } : undefined,
    cancelReason: seed.status === 'cancelled' ? 'Customer cancelled' : undefined,
  };
}

export const SEED_ORDERS: Order[] = SEEDS.map(build);

/**
 * SAMPLE ANALYTICS for the admin dashboard (historical, before today's live orders).
 * Replace with GET /admin/analytics?range=7d
 */
export const ADMIN_ANALYTICS = {
  /** net profit per day (after rider payouts, gateway fees, discounts, marketing & server) */
  last7Days: [
    { day: 'Mon', orders: 142, gmv: 48600, profit: 850 },
    { day: 'Tue', orders: 158, gmv: 53900, profit: 950 },
    { day: 'Wed', orders: 131, gmv: 44100, profit: 780 },
    { day: 'Thu', orders: 176, gmv: 61200, profit: 1090 },
    { day: 'Fri', orders: 214, gmv: 77800, profit: 1400 },
    { day: 'Sat', orders: 263, gmv: 95400, profit: 1740 },
    { day: 'Sun', orders: 241, gmv: 88700, profit: 1610 },
  ],
  categorySplit: [
    { key: 'food', label: 'Food', orders: 812, gmv: 268000 },
    { key: 'grocery', label: 'Grocery', orders: 401, gmv: 132500 },
    { key: 'fashion', label: 'Fashion', orders: 112, gmv: 69200 },
  ],
  areas: [
    { area: 'Madhapur', orders: 386, gmv: 128400 },
    { area: 'Kondapur', orders: 291, gmv: 97300 },
    { area: 'Hitech City', orders: 254, gmv: 88900 },
    { area: 'Gachibowli', orders: 198, gmv: 71200 },
    { area: 'Ameerpet', orders: 112, gmv: 44800 },
    { area: 'Kukatpally', orders: 84, gmv: 29100 },
  ],
  /** weekly P&L — all figures in ₹ */
  weeklyPnl: {
    gmv: 469700,
    markupRevenue: 34780,
    vendorCommission: 0,
    deliveryFees: 28650,
    platformFees: 3975,
    discounts: 6200,
    riderPayouts: 39750,
    gatewayFees: 6420,
    marketing: 4500,
    serverCosts: 2200,
  },
  pendingPayouts: {
    vendors: [
      { id: 'VEN1001', name: 'Spice Route Biryani', amount: 48250, orders: 212 },
      { id: 'VEN1002', name: 'FreshMart Supermarket', amount: 31840, orders: 176 },
      { id: 'VEN1003', name: 'Trendz Fashion Hub', amount: 22410, orders: 31 },
      { id: 'VEN1005', name: 'Pizza Piazza', amount: 18960, orders: 88 },
    ],
    riders: [
      { id: 'RID2001', name: 'Ravi Kumar', earnings: 4280, codHeld: 412, net: 3868 },
      { id: 'RID2002', name: 'Suresh Naik', earnings: 3150, codHeld: 1840, net: 1310 },
      { id: 'RID2003', name: 'Imran Shaikh', earnings: 5020, codHeld: 620, net: 4400 },
      { id: 'RID2004', name: 'Venkat Rao', earnings: 1980, codHeld: 2350, net: -370 },
    ],
  },
};
