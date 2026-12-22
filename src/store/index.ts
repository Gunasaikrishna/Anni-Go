import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import {
  FLUSH, PAUSE, PERSIST, persistReducer, persistStore, PURGE, REGISTER, REHYDRATE,
} from 'redux-persist';
import auth from './slices/authSlice';
import cart from './slices/cartSlice';
import orders from './slices/ordersSlice';
import partners from './slices/partnersSlice';
import settings from './slices/settingsSlice';

const rootReducer = combineReducers({ auth, cart, orders, partners, settings });

const persistConfig = {
  key: 'annigo-root',
  version: 2,
  storage: AsyncStorage,
  // auth = stay logged in; the rest keeps the demo data consistent across restarts.
  // When the backend is live keep only ['auth', 'cart', 'settings'] here.
  whitelist: ['auth', 'cart', 'orders', 'partners', 'settings'],
  throttle: 500,
};

export const store = configureStore({
  reducer: persistReducer(persistConfig, rootReducer),
  middleware: getDefault =>
    getDefault({
      serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] },
      immutableCheck: false, // large demo lists: keep dev mode snappy
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;
export type AppThunk<R = void> = (dispatch: AppDispatch, getState: () => RootState) => R;

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
