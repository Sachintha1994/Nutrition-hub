import { StatusBar } from 'expo-status-bar';

import AppTabs from '@/components/app-tabs';
import { SetupScreen } from '@/components/setup-screen';
import { SplashOverlay } from '@/components/splash-overlay';
import { AppStateProvider } from '@/hooks/useAppState';

export default function TabLayout() {
  return (
    <AppStateProvider>
      <StatusBar style="light" />
      <SplashOverlay />
      <AppTabs />
      <SetupScreen />
    </AppStateProvider>
  );
}
