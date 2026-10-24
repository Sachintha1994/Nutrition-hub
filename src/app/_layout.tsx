import { StatusBar } from 'expo-status-bar';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { AppStateProvider } from '@/hooks/useAppState';

export default function TabLayout() {
  return (
    <AppStateProvider>
      <StatusBar style="light" />
      <AnimatedSplashOverlay />
      <AppTabs />
    </AppStateProvider>
  );
}
