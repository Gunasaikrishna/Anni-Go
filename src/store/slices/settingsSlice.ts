import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { DEFAULT_PRICING } from '../../services/pricing';
import { PricingSettings } from '../../types';

export interface SettingsState {
  pricing: PricingSettings;
  /**
   * Demo helper: when ON, vendor + rider steps are auto-simulated so a single
   * customer login can see the full journey. Has no effect once real APIs are wired.
   */
  demoAutopilot: boolean;
}

const initialState: SettingsState = { pricing: DEFAULT_PRICING, demoAutopilot: false };

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    updatePricing(state, a: PayloadAction<Partial<PricingSettings>>) {
      state.pricing = { ...state.pricing, ...a.payload };
    },
    resetPricing(state) {
      state.pricing = DEFAULT_PRICING;
    },
    setDemoAutopilot(state, a: PayloadAction<boolean>) {
      state.demoAutopilot = a.payload;
    },
  },
});

export const { updatePricing, resetPricing, setDemoAutopilot } = settingsSlice.actions;
export default settingsSlice.reducer;
