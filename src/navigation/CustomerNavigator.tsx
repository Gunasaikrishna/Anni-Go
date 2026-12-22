import { NavigationContainer } from '@react-navigation/native';
import React, { useMemo } from 'react';
import { useAppSelector } from '../store';
import { navTheme, Stack, stackOpts, Tab, tabOpts } from './shared';
import { TabBar, TabIcons } from './TabBar';

// auth
import CustomerLogin from '../screens/auth/CustomerLogin';
import Otp from '../screens/auth/Otp';
import Welcome from '../screens/auth/Welcome';
// customer
import Addresses from '../screens/customer/Addresses';
import Cart from '../screens/customer/Cart';
import CustomerOrders from '../screens/customer/CustomerOrders';
import CustomerProfile from '../screens/customer/CustomerProfile';
import Home from '../screens/customer/Home';
import OrderTracking from '../screens/customer/OrderTracking';
import Payment from '../screens/customer/Payment';
import RateOrder from '../screens/customer/RateOrder';
import Search from '../screens/customer/Search';
import StoreScreen from '../screens/customer/Store';
// shared
import CallScreen from '../screens/common/CallScreen';

/** AnniGo app - customers only. */
function CustomerTabs() {
  const activeCount = useAppSelector(s =>
    s.orders.list.filter(o => o.customerId === s.auth.user?.id && ['placed', 'accepted', 'packed', 'rider_assigned', 'picked_up'].includes(o.status)).length,
  );
  const icons = useMemo<TabIcons>(
    () => ({
      Home: { icon: 'home-outline', iconActive: 'home', label: 'Home' },
      CustomerOrders: { icon: 'receipt-text-outline', iconActive: 'receipt-text', label: 'Orders', badge: activeCount },
      CustomerProfile: { icon: 'account-circle-outline', iconActive: 'account-circle', label: 'Account' },
    }),
    [activeCount],
  );
  return (
    <Tab.Navigator screenOptions={tabOpts} tabBar={p => <TabBar {...p} icons={icons} />}>
      <Tab.Screen name="Home" component={Home} />
      <Tab.Screen name="CustomerOrders" component={CustomerOrders} />
      <Tab.Screen name="CustomerProfile" component={CustomerProfile} />
    </Tab.Navigator>
  );
}

export default function CustomerNavigator() {
  const role = useAppSelector(s => s.auth.user?.role);
  const loggedIn = role === 'customer';

  return (
    <NavigationContainer theme={navTheme}>
      {/* key remounts the stack on login/logout -> clean history, no back-to-login */}
      <Stack.Navigator key={loggedIn ? 'customer' : 'auth'} screenOptions={stackOpts}>
        {!loggedIn ? (
          <>
            <Stack.Screen name="Welcome" component={Welcome} options={{ animation: 'fade' }} />
            <Stack.Screen name="CustomerLogin" component={CustomerLogin} />
            <Stack.Screen name="Otp" component={Otp} />
          </>
        ) : (
          <>
            <Stack.Screen name="CustomerTabs" component={CustomerTabs} options={{ animation: 'fade' }} />
            <Stack.Screen name="Store" component={StoreScreen} />
            <Stack.Screen name="Search" component={Search} options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="Cart" component={Cart} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="Payment" component={Payment} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="OrderTracking" component={OrderTracking} />
            <Stack.Screen name="RateOrder" component={RateOrder} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="Addresses" component={Addresses} />
            <Stack.Screen name="Call" component={CallScreen} options={{ animation: 'fade' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
