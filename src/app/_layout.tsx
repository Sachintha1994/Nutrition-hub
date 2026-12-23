import {
  Yaldevi_400Regular,
  Yaldevi_500Medium,
  Yaldevi_600SemiBold,
  Yaldevi_700Bold,
  useFonts,
} from '@expo-google-fonts/yaldevi';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import AppTabs from '@/components/app-tabs';
import { SetupScreen } from '@/components/setup-screen';
import { SplashOverlay } from '@/components/splash-overlay';
import { ToastProvider } from '@/components/ui/toast';
import { AppStateProvider } from '@/hooks/useAppState';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Yaldevi_400Regular,
    Yaldevi_500Medium,
    Yaldevi_600SemiBold,
    Yaldevi_700Bold,
  });
  // If the font can't load, the app still opens with the phone's own font.
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <AppStateProvider>
      <StatusBar style="light" />
      <ToastProvider>
        <AppTabs />
      </ToastProvider>
      <SetupScreen />
      <SplashOverlay />
    </AppStateProvider>
  );
}
