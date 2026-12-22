import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Address, AuthUser } from '../../types';

export interface AuthState {
  user: AuthUser | null;
  token: string | null;
  selectedAddressId: string | null;
}

const initialState: AuthState = { user: null, token: null, selectedAddressId: null };

/**
 * Persisted with redux-persist (AsyncStorage). The session survives app restarts and
 * is wiped only on logout or uninstall (android:allowBackup="false").
 */
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginSuccess(state, a: PayloadAction<{ user: AuthUser; token: string }>) {
      state.user = a.payload.user;
      state.token = a.payload.token;
      state.selectedAddressId = a.payload.user.addresses?.[0]?.id ?? null;
    },
    updateProfile(state, a: PayloadAction<Partial<AuthUser>>) {
      if (state.user) state.user = { ...state.user, ...a.payload };
    },
    addAddress(state, a: PayloadAction<Address>) {
      if (!state.user) return;
      state.user.addresses = [...(state.user.addresses ?? []), a.payload];
      state.selectedAddressId = a.payload.id;
    },
    selectAddress(state, a: PayloadAction<string>) {
      state.selectedAddressId = a.payload;
    },
    logout() {
      return initialState;
    },
  },
});

export const { loginSuccess, updateProfile, addAddress, selectAddress, logout } = authSlice.actions;
export default authSlice.reducer;
