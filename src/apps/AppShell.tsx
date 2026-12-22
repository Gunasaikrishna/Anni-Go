import React, { ComponentType, useEffect, useState } from 'react';
import { LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { enableFreeze, enableScreens } from 'react-native-screens';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import ErrorBoundary from '../components/ErrorBoundary';
import Splash from '../screens/Splash';
import DispatchEngine from '../services/DispatchEngine';
import { persistor, store } from '../store';

enableScreens(true);
enableFreeze(true); // inactive screens stop re-rendering -> smoother on low-end phones
LogBox.ignoreLogs(['Non-serializable values were found in the navigation state']);

/** keep the splash up for a short minimum so it never "blinks" on fast devices */
function useMinSplash(ms: number) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDone(true), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return done;
}

/** Common startup for both apps: store + persisted login, splash, error boundary, dispatch simulation. */
export default function AppShell({ Navigator, partner }: { Navigator: ComponentType; partner?: boolean }) {
  const splashDone = useMinSplash(900);
  const splash = <Splash partner={partner} />;
  return (
    <SafeAreaProvider>
      <Provider store={store}>
        <PersistGate loading={splash} persistor={persistor}>
          {splashDone ? (
            <ErrorBoundary>
              <DispatchEngine />
              <Navigator />
            </ErrorBoundary>
          ) : (
            splash
          )}
        </PersistGate>
      </Provider>
    </SafeAreaProvider>
  );
}
