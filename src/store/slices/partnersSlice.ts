import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { PRODUCTS, STORES } from '../../data/catalog';
import { RIDERS, RIDER_WALLET_SEED, VENDORS } from '../../data/people';
import { Product, Rider, Store, Vendor, WalletTxn } from '../../types';

/**
 * Vendors, stores, products, riders and rider wallets.
 * Replace with: GET /vendors, /riders, /stores, /products, /riders/:id/wallet
 */
export interface PartnersState {
  vendors: Vendor[];
  stores: Store[];
  products: Product[];
  riders: Rider[];
  wallet: WalletTxn[];
}

const initialState: PartnersState = {
  vendors: VENDORS,
  stores: STORES,
  products: PRODUCTS,
  riders: RIDERS,
  wallet: RIDER_WALLET_SEED,
};

const uid = () => Math.random().toString(36).slice(2, 9);

const partnersSlice = createSlice({
  name: 'partners',
  initialState,
  reducers: {
    // ---------- riders ----------
    setRiderOnline(state, a: PayloadAction<{ riderId: string; online: boolean }>) {
      const r = state.riders.find(x => x.id === a.payload.riderId);
      if (r) r.online = a.payload.online;
    },
    registerRider(state, a: PayloadAction<Rider>) {
      state.riders.push(a.payload);
    },
    setRiderStatus(state, a: PayloadAction<{ riderId: string; status: Rider['status'] }>) {
      const r = state.riders.find(x => x.id === a.payload.riderId);
      if (r) r.status = a.payload.status;
    },
    rateRider(state, a: PayloadAction<{ riderId: string; stars: number }>) {
      const r = state.riders.find(x => x.id === a.payload.riderId);
      if (r) r.rating = Math.round(((r.rating * 50 + a.payload.stars) / 51) * 10) / 10;
    },
    incrementRiderDeliveries(state, a: PayloadAction<string>) {
      const r = state.riders.find(x => x.id === a.payload);
      if (r) r.totalDeliveries += 1;
    },
    addWalletTxn(state, a: PayloadAction<Omit<WalletTxn, 'id' | 'at'> & { at?: number }>) {
      state.wallet.unshift({ id: uid(), at: Date.now(), ...a.payload });
    },

    // ---------- vendors / stores ----------
    registerVendor(state, a: PayloadAction<{ vendor: Vendor; store: Store }>) {
      state.vendors.push(a.payload.vendor);
      state.stores.push(a.payload.store);
    },
    setVendorStatus(state, a: PayloadAction<{ vendorId: string; status: Vendor['status'] }>) {
      const v = state.vendors.find(x => x.id === a.payload.vendorId);
      if (v) v.status = a.payload.status;
    },
    setStoreOpen(state, a: PayloadAction<{ storeId: string; isOpen: boolean }>) {
      const s = state.stores.find(x => x.id === a.payload.storeId);
      if (s) s.isOpen = a.payload.isOpen;
    },
    rateStore(state, a: PayloadAction<{ storeId: string; stars: number }>) {
      const s = state.stores.find(x => x.id === a.payload.storeId);
      if (!s) return;
      s.rating = Math.round(((s.rating * s.ratingCount + a.payload.stars) / (s.ratingCount + 1)) * 10) / 10;
      s.ratingCount += 1;
    },
    upsertProduct(state, a: PayloadAction<Product>) {
      const i = state.products.findIndex(p => p.id === a.payload.id);
      if (i >= 0) state.products[i] = a.payload;
      else state.products.push(a.payload);
    },
    toggleProductStock(state, a: PayloadAction<string>) {
      const p = state.products.find(x => x.id === a.payload);
      if (p) p.inStock = !p.inStock;
    },
    deleteProduct(state, a: PayloadAction<string>) {
      state.products = state.products.filter(p => p.id !== a.payload);
    },
    resetPartners() {
      return initialState;
    },
  },
});

export const {
  setRiderOnline, registerRider, setRiderStatus, rateRider, incrementRiderDeliveries, addWalletTxn,
  registerVendor, setVendorStatus, setStoreOpen, rateStore, upsertProduct, toggleProductStock,
  deleteProduct, resetPartners,
} = partnersSlice.actions;
export default partnersSlice.reducer;
