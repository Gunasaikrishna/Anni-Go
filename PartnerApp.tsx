/**
 * AnniGo Partner — app for store partners (vendors), delivery partners (riders) and admin.
 * (Customers use the AnniGo app: App.tsx)
 */
import React from 'react';
import AppShell from './src/apps/AppShell';
import PartnerNavigator from './src/navigation/PartnerNavigator';

export default function PartnerApp() {
  return <AppShell Navigator={PartnerNavigator} partner />;
}
