/** Rules for goals and profile fields. Pure functions only. */

import type { UserProfile } from './dailyLog';

export type DietType = UserProfile['dietType'];
export type NumberField =
  | 'goalCalories'
  | 'weight'
  | 'targetWeight'
  | 'goalProtein'
  | 'goalCarbs'
  | 'goalFats';

const LIMITS: Record<NumberField, { min: number; max: number; unit: string; optional?: boolean }> = {
  goalCalories: { min: 1000, max: 6000, unit: 'kcal' },
  weight: { min: 20, max: 400, unit: 'kg', optional: true },
  targetWeight: { min: 20, max: 400, unit: 'kg', optional: true },
  goalProtein: { min: 0, max: 600, unit: 'g' },
  goalCarbs: { min: 0, max: 1000, unit: 'g' },
  goalFats: { min: 0, max: 400, unit: 'g' },
};

/** The typed number, null for an empty optional field, or undefined if it can't be used. */
export function parseField(field: NumberField, text: string): number | null | undefined {
  const { min, max, optional } = LIMITS[field];
  const trimmed = text.trim().replace(',', '.');
  if (!trimmed) return optional ? null : undefined;
  if (!/^\d+(\.\d*)?$/.test(trimmed)) return undefined;
  // Weights keep one decimal; goals are whole numbers.
  const value = optional ? Math.round(Number(trimmed) * 10) / 10 : Math.round(Number(trimmed));
  return value >= min && value <= max ? value : undefined;
}

export function fieldHint(field: NumberField): string {
  const { min, max, unit } = LIMITS[field];
  return `Enter ${min} to ${max} ${unit}`;
}

const DIET_RATIOS: Record<DietType, { p: number; c: number; f: number }> = {
  balanced: { p: 0.25, c: 0.5, f: 0.25 },
  highprotein: { p: 0.35, c: 0.35, f: 0.3 },
  keto: { p: 0.25, c: 0.05, f: 0.7 },
  vegan: { p: 0.15, c: 0.65, f: 0.2 },
};

/** Grams of each macro that share out the calorie goal for a diet. */
export function macrosFor(calories: number, diet: DietType) {
  const ratio = DIET_RATIOS[diet];
  return {
    goalProtein: Math.round((calories * ratio.p) / 4),
    goalCarbs: Math.round((calories * ratio.c) / 4),
    goalFats: Math.round((calories * ratio.f) / 9),
  };
}
