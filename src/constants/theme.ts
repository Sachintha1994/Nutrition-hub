/**
 * KemaLog Design System
 * Curated for a luxury, modern fitness health experience:
 * Deep obsidian/graphite dark mode with refined luminance ratios,
 * consistent glass elevation, high legibility, and harmonious color harmonies.
 */

import '@/global.css';
import { Platform } from 'react-native';

export const Palette = {
  // Foundation Surfaces (Dark Luxury Obsidian)
  bg: '#090D16',            // Base canvas: deep midnight obsidian
  bgElevated: '#111726',    // Higher elevation surface
  bgSubtle: '#161F33',      // Subtle pill/item backings
  sheet: '#0F1523',         // Slide-up sheet base
  
  // Refined Translucent Card Surfaces
  card: 'rgba(21, 28, 44, 0.72)',
  cardGlass: 'rgba(255, 255, 255, 0.04)',
  cardHover: 'rgba(255, 255, 255, 0.07)',
  cardActive: 'rgba(255, 255, 255, 0.10)',
  
  // Precision Borders
  border: 'rgba(255, 255, 255, 0.08)',
  borderLight: 'rgba(255, 255, 255, 0.05)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',

  // Typography Hierarchy (WCAG AAA contrast aligned)
  text: '#F8FAFC',          // Primary: pure crisp white
  textSecondary: '#94A3B8', // Secondary: slate 400
  textMuted: '#7C8BA1',     // Tertiary/muted: light enough to read on cards

  // Cohesive Accent Harmonies
  emerald: '#10B981',       // Health / Primary Calories (Emerald 500)
  cyan: '#06B6D4',          // Protein / Fluid Focus (Cyan 500)
  blue: '#3B82F6',          // Analytics / Information (Blue 500)
  violet: '#8B5CF6',        // Dinner / Premium Accent (Violet 500)
  pink: '#EC4899',          // Fats / Highlight (Pink 500)
  amber: '#F59E0B',         // Carbs / Energy (Amber 500)
  orange: '#F97316',        // Cardio / Activity Burn (Orange 500)
  red: '#EF4444',           // Danger / Delete (Red 500)
} as const;

export const Gradients = {
  // Vibrant, unified brand gradients
  primary: ['#10B981', '#06B6D4'], // Emerald to Cyan (Health & Freshness)
  heroRing: ['#10B981', '#06B6D4', '#3B82F6'],
  violet: ['#8B5CF6', '#EC4899'],  // Violet to Pink
  cool: ['#3B82F6', '#8B5CF6'],    // Blue to Violet
  fire: ['#F97316', '#EF4444'],    // Orange to Red (Burn & Cardio)
  ocean: ['#06B6D4', '#3B82F6'],   // Cyan to Blue (Hydration)
  cardGlow: ['rgba(16, 185, 129, 0.12)', 'rgba(6, 182, 212, 0.02)'],
} as const;

/** Macro colour coding strictly unified across all dashboards & screens */
export const MacroColors = {
  calories: Palette.emerald,
  protein: Palette.cyan,
  carbs: Palette.amber,
  fats: Palette.pink,
} as const;

export const MealTypeStyle = {
  breakfast: { icon: 'cafe', color: Palette.amber, label: 'Breakfast' },
  lunch: { icon: 'fast-food', color: Palette.cyan, label: 'Lunch' },
  dinner: { icon: 'restaurant', color: Palette.violet, label: 'Dinner' },
  snack: { icon: 'nutrition', color: Palette.emerald, label: 'Snack' },
} as const;

const darkTokens = {
  text: Palette.text,
  background: Palette.bg,
  backgroundElement: Palette.bgElevated,
  backgroundSelected: Palette.bgSubtle,
  textSecondary: Palette.textSecondary,
};

export const Colors = {
  light: darkTokens,
  dark: darkTokens,
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 840;
