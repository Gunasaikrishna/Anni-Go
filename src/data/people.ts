import { Address, Rider, Vendor, WalletTxn } from '../types';
import { STORES } from './catalog';

/**
 * SAMPLE DATA — demo accounts. Replace with backend auth:
 *   POST /auth/customer/send-otp   { phone }
 *   POST /auth/customer/verify-otp { phone, otp }        -> { token, user }
 *   POST /auth/vendor/login        { vendorId, password } -> { token, user }
 *   POST /auth/rider/login         { riderId, password }  -> { token, user }
 *   POST /auth/admin/login         { username, password } -> { token, user }
 */
export const DEMO = {
  otp: '1234',
  vendorPassword: '123456',
  riderPassword: '123456',
  admin: { username: 'admin', password: 'admin123' },
  vendorIds: ['VEN1001 (Food)', 'VEN1002 (Grocery)', 'VEN1003 (Fashion)'],
  riderId: 'RID2001',
};

const DAY = 86400000;
const now = Date.now();

export const DEMO_ADDRESSES: Address[] = [
  { id: 'a1', label: 'Home', line: 'Flat 304, Sri Sai Residency, Street 5', area: 'Madhapur', city: 'Hyderabad', pincode: '500081' },
  { id: 'a2', label: 'Work', line: 'Tower B, 6th Floor, Mindspace IT Park', area: 'Hitech City', city: 'Hyderabad', pincode: '500081' },
];

const PAL = ['#0D4F3C', '#7C3AED', '#2563EB', '#C2410C', '#0891B2', '#BE185D', '#4D7C0F'];

export const RIDERS: Rider[] = [
  { id: 'RID2001', name: 'Ravi Kumar', phoneMasked: '+91 98xxxxxx21', vehicle: 'Bike', vehicleNo: 'TS09 EK 4521', rating: 4.8, online: false, distanceKm: 0.6, area: 'Madhapur', avatarColor: PAL[0], totalDeliveries: 1284, joinedAt: now - 300 * DAY, status: 'approved' },
  { id: 'RID2002', name: 'Suresh Naik', phoneMasked: '+91 97xxxxxx08', vehicle: 'Scooter', vehicleNo: 'TS07 GH 1190', rating: 4.6, online: true, distanceKm: 0.9, area: 'Madhapur', avatarColor: PAL[1], totalDeliveries: 842, joinedAt: now - 210 * DAY, status: 'approved' },
  { id: 'RID2003', name: 'Imran Shaikh', phoneMasked: '+91 99xxxxxx67', vehicle: 'Bike', vehicleNo: 'TS08 JK 7781', rating: 4.7, online: true, distanceKm: 1.4, area: 'Kondapur', avatarColor: PAL[2], totalDeliveries: 1530, joinedAt: now - 410 * DAY, status: 'approved' },
  { id: 'RID2004', name: 'Venkat Rao', phoneMasked: '+91 90xxxxxx45', vehicle: 'EV', vehicleNo: 'TS09 EV 0091', rating: 4.5, online: true, distanceKm: 2.1, area: 'Gachibowli', avatarColor: PAL[3], totalDeliveries: 455, joinedAt: now - 120 * DAY, status: 'approved' },
  { id: 'RID2005', name: 'Arjun Reddy', phoneMasked: '+91 88xxxxxx32', vehicle: 'Bike', vehicleNo: 'TS10 AB 3344', rating: 4.4, online: true, distanceKm: 1.7, area: 'Hitech City', avatarColor: PAL[4], totalDeliveries: 312, joinedAt: now - 90 * DAY, status: 'approved' },
  { id: 'RID2006', name: 'Mahesh Yadav', phoneMasked: '+91 81xxxxxx90', vehicle: 'Cycle', vehicleNo: '—', rating: 4.2, online: false, distanceKm: 3.0, area: 'Kukatpally', avatarColor: PAL[5], totalDeliveries: 48, joinedAt: now - 12 * DAY, status: 'pending' },
];

const OWNERS: Record<string, string> = {
  VEN1001: 'Abdul Rahman', VEN1002: 'Srinivas Goud', VEN1003: 'Priya Sharma', VEN1004: 'Lakshmi Iyer',
  VEN1005: 'Rahul Mehta', VEN1006: 'Kiran Rao', VEN1007: 'Farhan Ali', VEN1008: 'Chen Wei',
  VEN1009: 'Anitha Reddy', VEN1010: 'Ramesh Babu', VEN1011: 'Gopal Krishna', VEN1012: 'Meena Kumari',
  VEN1013: 'Vikram Singh', VEN1014: 'Sneha Patel',
};

export const VENDORS: Vendor[] = STORES.map((s, i) => ({
  id: s.vendorId,
  storeId: s.id,
  businessName: s.name,
  ownerName: OWNERS[s.vendorId] ?? 'Owner',
  phoneMasked: `+91 9${i}xxxxxx${10 + i}`,
  category: s.category,
  area: s.area,
  gstin: `36ABCDE${1000 + i}F1Z${i % 9}`,
  fssai: s.category === 'food' ? `1362100${2000 + i}` : undefined,
  status: 'approved',
  joinedAt: now - (200 - i * 10) * DAY,
}));

/** Opening wallet history for the demo rider. Positive = owed to rider, cod = owed to AnniGo. */
export const RIDER_WALLET_SEED: WalletTxn[] = [
  { id: 'w1', riderId: 'RID2001', type: 'earning', amount: 32, orderId: 'AG10021', at: now - 1 * DAY },
  { id: 'w2', riderId: 'RID2001', type: 'cod_collected', amount: 412, orderId: 'AG10021', at: now - 1 * DAY },
  { id: 'w3', riderId: 'RID2001', type: 'earning', amount: 28, orderId: 'AG10018', at: now - 2 * DAY },
  { id: 'w4', riderId: 'RID2001', type: 'incentive', amount: 150, at: now - 2 * DAY, note: '20 deliveries bonus' },
  { id: 'w5', riderId: 'RID2001', type: 'earning', amount: 41, orderId: 'AG10012', at: now - 3 * DAY },
  { id: 'w6', riderId: 'RID2001', type: 'cod_collected', amount: 286, orderId: 'AG10012', at: now - 3 * DAY },
  { id: 'w7', riderId: 'RID2001', type: 'cod_deposit', amount: 286, at: now - 3 * DAY + 3600000, note: 'Paid via UPI QR' },
  { id: 'w8', riderId: 'RID2001', type: 'payout', amount: 1850, at: now - 6 * DAY, note: 'Weekly payout to bank' },
];

export const COMPANY_UPI = {
  vpa: 'annigo@ybl', // TODO: replace with your real business UPI ID
  name: 'AnniGo Technologies',
};
