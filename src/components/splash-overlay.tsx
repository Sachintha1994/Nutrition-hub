import { useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import Animated, { Keyframe } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Palette } from '@/constants/theme';

const fadeOut = new Keyframe({ 0: { opacity: 1 }, 30: { opacity: 1 }, 100: { opacity: 0 } });

/** Fades from the native splash colour into the app. */
export function SplashOverlay() {
  const [visible, setVisible] = useState(Platform.OS !== 'web');
  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      entering={fadeOut.duration(500).withCallback((finished: boolean) => {
        'worklet';
        if (finished) scheduleOnRN(setVisible, false);
      })}
      style={styles.overlay}
    />
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: Palette.band, zIndex: 1000 },
});
