import { NavigationContainer } from '@react-navigation/native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useAppSelector } from '../store';
import { selectRiderOffers, selectVendorOrders } from '../store/selectors';
import { navTheme, Stack, stackOpts, Tab, tabOpts } from './shared';
import { TabBar, TabIcons } from './TabBar';

// auth
import PartnerLogin from '../screens/auth/PartnerLogin';
import PartnerWelcome from '../screens/auth/PartnerWelcome';
import RiderRegister from '../screens/auth/RiderRegister';
import VendorRegister from '../screens/auth/VendorRegister';
// vendor
import ProductEditor from '../screens/vendor/ProductEditor';
import VendorCatalog from '../screens/vendor/VendorCatalog';
import VendorEarnings from '../screens/vendor/VendorEarnings';
import VendorOrderDetail from '../screens/vendor/VendorOrderDetail';
import VendorOrders from '../screens/vendor/VendorOrders';
import VendorProfile from '../screens/vendor/VendorProfile';
// rider
import PayDues from '../screens/rider/PayDues';
import RiderDelivery from '../screens/rider/RiderDelivery';
import RiderHistory from '../screens/rider/RiderHistory';
import RiderHome from '../screens/rider/RiderHome';
import RiderOfferModal from '../screens/rider/RiderOfferModal';
import RiderProfile from '../screens/rider/RiderProfile';
import RiderWallet from '../screens/rider/RiderWallet';
// admin
import AdminDashboard from '../screens/admin/AdminDashboard';
import AdminFinance from '../screens/admin/AdminFinance';
import AdminOrderDetail from '../screens/admin/AdminOrderDetail';
import AdminOrders from '../screens/admin/AdminOrders';
import AdminPartners from '../screens/admin/AdminPartners';
import Payouts from '../screens/admin/Payouts';
import PricingSettings from '../screens/admin/PricingSettings';
// shared
import CallScreen from '../screens/common/CallScreen';

/** AnniGo Partner app - store partners (vendors), delivery partners (riders) and admin. */
function VendorTabs() {
  const newCount = useAppSelector(s => selectVendorOrders(s).filter(o => o.status === 'placed').length);
  const icons = useMemo<TabIcons>(
    () => ({
      VendorOrders: { icon: 'clipboard-list-outline', iconActive: 'clipboard-list', label: 'Orders', badge: newCount },
      VendorCatalog: { icon: 'storefront-outline', iconActive: 'storefront', label: 'Catalog' },
      VendorEarnings: { icon: 'chart-box-outline', iconActive: 'chart-box', label: 'Earnings' },
      VendorProfile: { icon: 'account-circle-outline', iconActive: 'account-circle', label: 'Profile' },
    }),
    [newCount],
  );
  return (
    <Tab.Navigator screenOptions={tabOpts} tabBar={p => <TabBar {...p} icons={icons} />}>
      <Tab.Screen name="VendorOrders" component={VendorOrders} />
      <Tab.Screen name="VendorCatalog" component={VendorCatalog} />
      <Tab.Screen name="VendorEarnings" component={VendorEarnings} />
      <Tab.Screen name="VendorProfile" component={VendorProfile} />
    </Tab.Navigator>
  );
}

function RiderTabs() {
  const offers = useAppSelector(selectRiderOffers).length;
  const icons = useMemo<TabIcons>(
    () => ({
      RiderHome: { icon: 'moped-outline', iconActive: 'moped', label: 'Home', badge: offers },
      RiderHistory: { icon: 'history', iconActive: 'history', label: 'Deliveries' },
      RiderWallet: { icon: 'wallet-outline', iconActive: 'wallet', label: 'Wallet' },
      RiderProfile: { icon: 'account-circle-outline', iconActive: 'account-circle', label: 'Profile' },
    }),
    [offers],
  );
  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator screenOptions={tabOpts} tabBar={p => <TabBar {...p} icons={icons} />}>
        <Tab.Screen name="RiderHome" component={RiderHome} />
        <Tab.Screen name="RiderHistory" component={RiderHistory} />
        <Tab.Screen name="RiderWallet" component={RiderWallet} />
        <Tab.Screen name="RiderProfile" component={RiderProfile} />
      </Tab.Navigator>
      {/* incoming delivery request pops over any rider tab */}
      <RiderOfferModal />
    </View>
  );
}

function AdminTabs() {
  const icons = useMemo<TabIcons>(
    () => ({
      AdminDashboard: { icon: 'view-dashboard-outline', iconActive: 'view-dashboard', label: 'Dashboard' },
      AdminOrders: { icon: 'clipboard-text-outline', iconActive: 'clipboard-text', label: 'Orders' },
      AdminPartners: { icon: 'account-group-outline', iconActive: 'account-group', label: 'Partners' },
      AdminFinance: { icon: 'finance', iconActive: 'finance', label: 'Finance' },
    }),
    [],
  );
  return (
    <Tab.Navigator screenOptions={tabOpts} tabBar={p => <TabBar {...p} icons={icons} />}>
      <Tab.Screen name="AdminDashboard" component={AdminDashboard} />
      <Tab.Screen name="AdminOrders" component={AdminOrders} />
      <Tab.Screen name="AdminPartners" component={AdminPartners} />
      <Tab.Screen name="AdminFinance" component={AdminFinance} />
    </Tab.Navigator>
  );
}

export default function PartnerNavigator() {
  const userRole = useAppSelector(s => s.auth.user?.role);
  // a customer session never belongs in the partner app
  const role = userRole === 'customer' ? undefined : userRole;

  return (
    <NavigationContainer theme={navTheme}>
      {/* key={role} remounts the stack on login/logout -> clean history, no back-to-login */}
      <Stack.Navigator key={role ?? 'auth'} screenOptions={stackOpts}>
        {!role ? (
          <>
            <Stack.Screen name="PartnerWelcome" component={PartnerWelcome} options={{ animation: 'fade' }} />
            <Stack.Screen name="PartnerLogin" component={PartnerLogin} />
            <Stack.Screen name="VendorRegister" component={VendorRegister} />
            <Stack.Screen name="RiderRegister" component={RiderRegister} />
          </>
        ) : role === 'vendor' ? (
          <>
            <Stack.Screen name="VendorTabs" component={VendorTabs} options={{ animation: 'fade' }} />
            <Stack.Screen name="VendorOrderDetail" component={VendorOrderDetail} />
            <Stack.Screen name="ProductEditor" component={ProductEditor} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="Call" component={CallScreen} options={{ animation: 'fade' }} />
          </>
        ) : role === 'rider' ? (
          <>
            <Stack.Screen name="RiderTabs" component={RiderTabs} options={{ animation: 'fade' }} />
            <Stack.Screen name="RiderDelivery" component={RiderDelivery} />
            <Stack.Screen name="PayDues" component={PayDues} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="Call" component={CallScreen} options={{ animation: 'fade' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="AdminTabs" component={AdminTabs} options={{ animation: 'fade' }} />
            <Stack.Screen name="AdminOrderDetail" component={AdminOrderDetail} />
            <Stack.Screen name="PricingSettings" component={PricingSettings} />
            <Stack.Screen name="Payouts" component={Payouts} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
