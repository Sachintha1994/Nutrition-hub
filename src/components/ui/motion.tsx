import { useEffect, useRef, useState } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Motion } from '@/constants/theme';

const easeOut = Easing.out(Easing.cubic);

/** A shared value that moves to `target` each time it changes, starting from 0. */
export function useProgress(target: number) {
  const value = useSharedValue(0);
  useEffect(() => {
    value.value = withTiming(target, { duration: Motion.long, easing: easeOut });
  }, [target, value]);
  return value;
}

/** Fills its parent along one side. `progress` goes from 0 to 1. */
export function Fill({
  progress,
  axis,
  style,
  children,
}: {
  progress: number;
  axis: 'width' | 'height';
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const value = useProgress(Math.max(0, Math.min(1, progress || 0)));
  const animated = useAnimatedStyle(() => {
    const size = `${value.value * 100}%` as const;
    return axis === 'width' ? { width: size } : { height: size };
  });
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** Counts from the last number shown to the new one. */
export function useCountTo(target: number) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(target);
  const from = useRef(target);

  useEffect(() => {
    const start = from.current;
    if (start === target) return;
    if (reduced) {
      from.current = target;
      setShown(target);
      return;
    }
    const startedAt = Date.now();
    let frame = 0;
    const step = () => {
      const t = Math.min(1, (Date.now() - startedAt) / Motion.long);
      from.current = Math.round(start + (target - start) * (1 - (1 - t) ** 3));
      setShown(from.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, reduced]);

  return shown;
}
