/** Rules for the weight log and its chart. Pure functions only. */

import { dateFromKey, dayKey, type StoredState } from './dailyLog';

export interface WeightEntry {
  /** Local date, YYYY-MM-DD. */
  key: string;
  kg: number;
}

export type WeightRange = 'month' | 'quarter' | 'all';

const RANGE_DAYS: Record<WeightRange, number> = { month: 30, quarter: 90, all: Infinity };

export const formatKg = (kg: number) => `${kg.toFixed(1)} kg`;

/** Every logged weight, oldest first. */
export function listWeights(state: StoredState): WeightEntry[] {
  return Object.keys(state.weights)
    .sort()
    .map((key) => ({ key, kg: state.weights[key] }));
}

/** Saves one day's weight, or removes it with null. The profile follows the newest entry. */
export function setWeight(state: StoredState, key: string, kg: number | null): StoredState {
  const { [key]: _old, ...weights } = state.weights;
  if (kg !== null) weights[key] = kg;
  const next = { ...state, weights };
  const newest = Object.keys(weights).sort().pop();
  const weight = newest ? weights[newest] : null;
  return { ...next, userProfile: { ...state.userProfile, weight } };
}

const dayNumber = (key: string) => Math.round(dateFromKey(key).getTime() / 86_400_000);

export function inRange(entries: WeightEntry[], range: WeightRange, todayKey: string): WeightEntry[] {
  const first = dayNumber(todayKey) - RANGE_DAYS[range];
  return entries.filter((entry) => dayNumber(entry.key) > first);
}

/** The day before or after, as a key. */
export const shiftKey = (key: string, days: number) => dayKey(dateFromKey(key, days));

const STEPS = [0.5, 1, 2, 5, 10, 20, 50, 100];

export interface WeightChart {
  /** x and y go from 0 to 1. y is 0 at the bottom. */
  points: { entry: WeightEntry; x: number; y: number }[];
  ticks: { kg: number; y: number }[];
  /** Null without a target, or when it is so far away that it would flatten the line. */
  targetY: number | null;
}

/** Places the entries by date and weight. Needs at least one entry. */
export function weightChart(entries: WeightEntry[], target: number | null): WeightChart {
  const kgs = entries.map((entry) => entry.kg);
  const low = Math.min(...kgs);
  const high = Math.max(...kgs);
  const showTarget =
    target !== null && Math.max(low - target, target - high) <= Math.max(5, (high - low) * 2);

  // At least 2 kg tall, so a change of a few hundred grams doesn't look dramatic.
  const from = Math.min(low, showTarget ? target : low);
  const to = Math.max(high, showTarget ? target : high);
  const pad = Math.max(0.3, (2 - (to - from)) / 2);
  const step = STEPS.find((size) => (to - from + pad * 2) / size <= 4) ?? 100;
  const bottom = Math.floor((from - pad) / step) * step;
  const top = Math.ceil((to + pad) / step) * step;
  const y = (kg: number) => (kg - bottom) / (top - bottom);

  const firstDay = dayNumber(entries[0].key);
  const days = dayNumber(entries[entries.length - 1].key) - firstDay;
  return {
    points: entries.map((entry) => ({
      entry,
      x: days ? (dayNumber(entry.key) - firstDay) / days : 0.5,
      y: y(entry.kg),
    })),
    ticks: Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => ({
      kg: bottom + i * step,
      y: y(bottom + i * step),
    })),
    targetY: showTarget ? y(target) : null,
  };
}
