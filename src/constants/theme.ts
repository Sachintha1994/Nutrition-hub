/**
 * The KemaLog look: a rice-and-curry lunch on a banana leaf.
 * Leaf green leads, white is the plate and the page, turmeric marks progress.
 */

import { Platform } from 'react-native';

export const Palette = {
  // The green band at the top of every screen
  band: '#0F4A35',
  bandDeep: '#0A3A29',
  leaf: '#2F8F57',
  leafLight: '#4BA76C',
  onBand: '#FFFFFF',
  onBandMuted: '#BFDCCB',

  // The page
  paper: '#FFFFFF',
  mist: '#EFF5F0',
  line: '#DCE6DF',
  ink: '#14261D',
  inkMuted: '#55665C',

  // Spices and water
  turmeric: '#F6B91A',
  turmericSoft: '#FEF1CB',
  paprika: '#DE622B',
  paprikaSoft: '#FDE9DF',
  brinjal: '#6B3A7D',
  brinjalSoft: '#F0E6F4',
  water: '#1F78A8',
  waterSoft: '#DFF0F8',
  danger: '#B3261E',
  dangerSoft: '#FBE6E4',
} as const;

export const MacroColors = {
  protein: Palette.brinjal,
  carbs: Palette.turmeric,
  fats: Palette.paprika,
} as const;

export const MealTypeStyle = {
  breakfast: { icon: 'sunny', color: '#8A5B00', soft: Palette.turmericSoft, label: 'Breakfast' },
  lunch: { icon: 'restaurant', color: Palette.band, soft: '#DDF0E3', label: 'Lunch' },
  dinner: { icon: 'moon', color: Palette.brinjal, soft: Palette.brinjalSoft, label: 'Dinner' },
  snack: { icon: 'nutrition', color: '#A9431A', soft: Palette.paprikaSoft, label: 'Snack' },
} as const;

/** Yaldevi, by the Sri Lankan type studio Mooniak. One family name per weight, loaded in _layout. */
export const Fonts = {
  regular: 'Yaldevi_400Regular',
  medium: 'Yaldevi_500Medium',
  semibold: 'Yaldevi_600SemiBold',
  bold: 'Yaldevi_700Bold',
} as const;

export const Radius = {
  sm: 12,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

/** Space the tab bar takes at the bottom of a screen. */
export const BottomTabInset = Platform.select({ ios: 50, android: 80, web: 72 }) ?? 0;
