import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt } from '@/components/ui/text';
import { BottomTabInset, Motion, Palette, Radius } from '@/constants/theme';

interface ToastMessage {
  text: string;
  /** Takes back what the message says was done. */
  onUndo?: () => void;
}

const ToastContext = createContext<(message: ToastMessage) => void>(() => {});

export const useToast = () => useContext(ToastContext);

/** Longer when there is something to press. */
const lifetime = (message: ToastMessage) => (message.onUndo ? 7000 : 3000);

/** Shows one short message above the tab bar. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState<{ id: number; message: ToastMessage } | null>(null);

  const show = useMemo(() => {
    let id = 0;
    return (message: ToastMessage) => setCurrent({ id: ++id, message });
  }, []);

  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setCurrent(null), lifetime(current.message));
    return () => clearTimeout(timer);
  }, [current]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {current && (
        <View style={[styles.place, { bottom: BottomTabInset + insets.bottom + 12 }]} pointerEvents="box-none">
          <Animated.View
            key={current.id}
            entering={FadeInDown.duration(Motion.short)}
            exiting={FadeOut.duration(Motion.short)}
            style={styles.toast}
            accessibilityLiveRegion="polite"
            role="status">
            <Txt color="#FFFFFF" numberOfLines={2} style={{ flexShrink: 1 }}>
              {current.message.text}
            </Txt>
            {current.message.onUndo && (
              <Pressable
                nativeID="toast-undo"
                accessibilityRole="button"
                hitSlop={14}
                onPress={() => {
                  current.message.onUndo?.();
                  setCurrent(null);
                }}>
                <Txt variant="strong" color={Palette.turmeric}>
                  Undo
                </Txt>
              </Pressable>
            )}
          </Animated.View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    minHeight: 50,
    maxWidth: 480,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: Radius.md,
    backgroundColor: Palette.ink,
  },
});
