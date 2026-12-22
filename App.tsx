/**
 * AnniGo — Everything you need. Just go Anni Go.
 * Customer app: browse nearby stores, order, pay, track and rate.
 * (Vendors, delivery partners and admin use the AnniGo Partner app: PartnerApp.tsx)
 */
import React from 'react';
import AppShell from './src/apps/AppShell';
import CustomerNavigator from './src/navigation/CustomerNavigator';

export default function App() {
  return <AppShell Navigator={CustomerNavigator} />;
}
