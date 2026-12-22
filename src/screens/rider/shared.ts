import { createSelector } from '@reduxjs/toolkit';
import { RootState, useAppSelector } from '../../store';
import { selectRiderOrders, selectRiderWallet } from '../../store/selectors';
import { WalletTxnType } from '../../types';

export function useMeRider() {
  const id = useAppSelector(s => s.auth.user?.id);
  return useAppSelector(s => s.partners.riders.find(r => r.id === id));
}

export const selectActiveRiderOrder = createSelector([selectRiderOrders], orders =>
  orders.find(o => o.status === 'rider_assigned' || o.status === 'picked_up'),
);

export const selectDeliveredRiderOrders = createSelector([selectRiderOrders], orders =>
  orders.filter(o => o.status === 'delivered').sort((a, b) => lastAt(b) - lastAt(a)),
);

export const lastAt = (o: { timeline: { at: number }[]; createdAt: number }) =>
  o.timeline[o.timeline.length - 1]?.at ?? o.createdAt;

export function useMyWallet() {
  return useAppSelector((s: RootState) => selectRiderWallet(s, s.auth.user?.id ?? ''));
}

export const isToday = (ts: number) => new Date(ts).toDateString() === new Date().toDateString();
export const withinDays = (ts: number, d: number) => Date.now() - ts < d * 86400000;

export const TXN_META: Record<WalletTxnType, { label: string; icon: string; color: string; bg: string; sign: string }> = {
  earning: { label: 'Delivery earning', icon: 'moped', color: '#16A34A', bg: '#E8F7EE', sign: '+' },
  incentive: { label: 'Incentive', icon: 'gift-outline', color: '#7C3AED', bg: '#F1EBFE', sign: '+' },
  cod_collected: { label: 'COD cash collected', icon: 'cash', color: '#E69A00', bg: '#FFF4DC', sign: '' },
  cod_deposit: { label: 'COD deposited to AnniGo', icon: 'qrcode-scan', color: '#2563EB', bg: '#EAF1FE', sign: '−' },
  payout: { label: 'Weekly payout to bank', icon: 'bank-transfer-out', color: '#0D4F3C', bg: '#E6F0EC', sign: '' },
};
