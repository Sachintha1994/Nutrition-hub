import React from 'react';
import Animated, { ZoomIn, ZoomOut } from 'react-native-reanimated';

import { FoodArt } from '@/components/ui/food-art';
import { MealTypeStyle, Motion } from '@/constants/theme';
import type { MealType } from '@/lib/dailyLog';

/** Where each meal's dish lies on the leaf, clear of the plate. */
const SPOTS = {
  breakfast: { left: '3%', top: '13%' },
  lunch: { left: '3%', bottom: '9%' },
  dinner: { right: '7%', top: '15%' },
  snack: { right: '9%', bottom: '13%' },
} as const;

/** Puts a dish on the banana leaf for each of these meals. */
export function LeafDishes({ types, size }: { types: MealType[]; size: number }) {
  return types.map((type) => (
    <Animated.View
      key={type}
      entering={ZoomIn.duration(Motion.medium)}
      exiting={ZoomOut.duration(Motion.short)}
      style={[{ position: 'absolute' }, SPOTS[type]]}>
      <FoodArt name={MealTypeStyle[type].art} size={size} />
    </Animated.View>
  ));
}
