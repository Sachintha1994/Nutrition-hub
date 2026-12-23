/**
 * Rules for the daily tracking data. Pure functions only: no storage, no React.
 * Each local calendar day has its own record, and totals are worked out from the
 * records rather than stored.
 */

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealLog {
  id: string;
  time: string;
  name: string;
  category: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  portion: number;
  type: MealType;
}

export interface UserProfile {
  name: string;
  goalCalories: number;
  /** Kilograms, or null when the person didn't give it. Follows the newest logged weight. */
  weight: number | null;
  targetWeight: number | null;
  dietType: 'balanced' | 'highprotein' | 'keto' | 'vegan';
  goalProtein: number;
  goalCarbs: number;
  goalFats: number;
}

export interface DayRecord {
  logs: MealLog[];
  waterLogged: number;
  activeBurn: number;
  /** The calorie goal on that day, so later goal changes don't rewrite history. */
  goalCalories: number;
}

/** A food the person saved. Values are for one serving. */
export interface CustomFood {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface StoredState {
  version: 3;
  /** False until the person has set their own goals. */
  setupDone: boolean;
  userProfile: UserProfile;
  customFoods: CustomFood[];
  /** Keyed by local date, YYYY-MM-DD. */
  days: Record<string, DayRecord>;
  /** Body weight in kilograms, at most one a day. Keyed like `days`. */
  weights: Record<string, number>;
}

export interface CalendarDay {
  key: string;
  date: Date;
  calories: number;
  hasMeals: boolean;
  isCompleted: boolean;
}

/** A day counts as on track once this share of the calorie goal is logged. */
const ON_TRACK_RATIO = 0.75;

export const DEFAULT_PROFILE: UserProfile = {
  name: '',
  goalCalories: 2000,
  weight: null,
  targetWeight: null,
  dietType: 'balanced',
  goalProtein: 125,
  goalCarbs: 250,
  goalFats: 56,
};

/** The sample profile that early builds started everyone with. */
const DEMO_NAME = 'Alex Carter';

export const emptyState = (): StoredState => ({
  version: 3,
  setupDone: false,
  userProfile: { ...DEFAULT_PROFILE },
  customFoods: [],
  days: {},
  weights: {},
});

/** The meal people usually eat at this hour. */
export function mealTypeAt(hour: number): MealType {
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snack';
}

/** Puts a deleted meal back in its old place. Ids hold the time it was logged. */
export function restoreMeal(day: DayRecord, meal: MealLog): MealLog[] {
  if (day.logs.some((other) => other.id === meal.id)) return day.logs;
  const at = day.logs.findIndex((other) => other.id > meal.id);
  return at < 0 ? [...day.logs, meal] : [...day.logs.slice(0, at), meal, ...day.logs.slice(at)];
}

/** How far back to look for foods the person eats often. */
const USUAL_DAYS = 30;
const MAX_USUAL = 6;

/** The same food, whatever the case or spacing of its name. */
export const foodKey = (name: string) => name.trim().toLowerCase();

/**
 * What the person usually has at each meal, most often first, as they last logged it.
 * Today is left out so the order holds still while they are logging.
 */
export function getUsualFoods(state: StoredState, todayKey: string): Record<MealType, MealLog[]> {
  const from = dayKey(dateFromKey(todayKey, -USUAL_DAYS));
  const recentDays = Object.keys(state.days)
    .filter((key) => key >= from && key < todayKey)
    .sort()
    .reverse();

  const usualFor = (type: MealType) => {
    const foods = new Map<string, { last: MealLog; days: Set<string> }>();
    for (const key of recentDays) {
      for (const meal of [...state.days[key].logs].reverse()) {
        if (meal.type !== type) continue;
        const food = foods.get(foodKey(meal.name)) ?? { last: meal, days: new Set<string>() };
        food.days.add(key);
        foods.set(foodKey(meal.name), food);
      }
    }
    // The sort is stable, so foods eaten equally often stay newest first.
    return [...foods.values()]
      .sort((a, b) => b.days.size - a.days.size)
      .slice(0, MAX_USUAL)
      .map(({ last }) => last);
  };

  return {
    breakfast: usualFor('breakfast'),
    lunch: usualFor('lunch'),
    dinner: usualFor('dinner'),
    snack: usualFor('snack'),
  };
}

/** Local calendar date as YYYY-MM-DD. toISOString() would give the UTC date. */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** The day `offset` days away from `key`, at noon so clock changes can't shift the date. */
export function dateFromKey(key: string, offset = 0): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day + offset, 12);
}

export function getDay(state: StoredState, key: string): DayRecord {
  return (
    state.days[key] ?? {
      logs: [],
      waterLogged: 0,
      activeBurn: 0,
      goalCalories: state.userProfile.goalCalories,
    }
  );
}

export function updateDay(
  state: StoredState,
  key: string,
  change: (day: DayRecord) => Partial<DayRecord>
): StoredState {
  const day = getDay(state, key);
  return { ...state, days: { ...state.days, [key]: { ...day, ...change(day) } } };
}

export function updateProfile(
  state: StoredState,
  key: string,
  profile: Partial<UserProfile>
): StoredState {
  const next = { ...state, userProfile: { ...state.userProfile, ...profile } };
  // Today follows the new goal; earlier days keep the goal they had.
  return state.days[key]
    ? updateDay(next, key, () => ({ goalCalories: next.userProfile.goalCalories }))
    : next;
}

export function dayCalories(day: DayRecord): number {
  return day.logs.reduce((sum, meal) => sum + meal.calories, 0);
}

/** The last `count` days, oldest first, ending on `todayKey`. */
export function getCalendar(state: StoredState, todayKey: string, count: number): CalendarDay[] {
  return Array.from({ length: count }, (_, i) => {
    const date = dateFromKey(todayKey, i - (count - 1));
    const key = dayKey(date);
    const day = getDay(state, key);
    const calories = dayCalories(day);
    const hasMeals = day.logs.length > 0;
    return {
      key,
      date,
      calories,
      hasMeals,
      isCompleted: hasMeals && calories >= (day.goalCalories || 2000) * ON_TRACK_RATIO,
    };
  });
}

/** Consecutive days with a meal, ending today, or yesterday if today is still empty. */
export function getStreak(state: StoredState, todayKey: string): number {
  const hasMeals = (offset: number) =>
    getDay(state, dayKey(dateFromKey(todayKey, offset))).logs.length > 0;

  let offset = hasMeals(0) ? 0 : -1;
  let streak = 0;
  while (hasMeals(offset)) {
    streak += 1;
    offset -= 1;
  }
  return streak;
}

/** Days from the first record up to today, at least 1 and at most `max`. */
export function getTrackedDays(state: StoredState, todayKey: string, max: number): number {
  const first = Object.keys(state.days).sort()[0];
  if (!first || first >= todayKey) return 1;
  const days = Math.round(
    (dateFromKey(todayKey).getTime() - dateFromKey(first).getTime()) / 86_400_000
  );
  return Math.min(max, days + 1);
}

/**
 * Reads saved data of any version. Version 1 kept one running list for all days,
 * version 2 had no custom foods, and early version 3 data had no weights.
 */
export function migrate(saved: any, now: Date): StoredState {
  const isDemo = !saved?.userProfile || saved.userProfile.name === DEMO_NAME;
  const userProfile: UserProfile = { ...DEFAULT_PROFILE, ...(isDemo ? null : saved.userProfile) };
  const setupDone: boolean = saved?.setupDone ?? !isDemo;
  if (saved?.version >= 2) {
    return {
      version: 3,
      setupDone,
      userProfile,
      customFoods: saved.customFoods ?? [],
      days: saved.days ?? {},
      weights: saved.weights ?? {},
    };
  }

  let state: StoredState = { version: 3, setupDone, userProfile, customFoods: [], days: {}, weights: {} };
  const lastLogged = saved?.lastLoggedDate ? new Date(saved.lastLoggedDate) : now;
  const fallbackKey = dayKey(Number.isNaN(lastLogged.getTime()) ? now : lastLogged);

  for (const meal of (saved?.logs ?? []) as MealLog[]) {
    // Version 1 ids are "log_<timestamp>", which tells us the real day.
    const loggedAt = Number(/^log_(\d+)$/.exec(meal.id)?.[1]);
    const key = loggedAt ? dayKey(new Date(loggedAt)) : fallbackKey;
    state = updateDay(state, key, (day) => ({ logs: [...day.logs, meal] }));
  }
  if (saved?.waterLogged || saved?.activeBurn) {
    state = updateDay(state, fallbackKey, () => ({
      waterLogged: saved.waterLogged ?? 0,
      activeBurn: saved.activeBurn ?? 0,
    }));
  }
  // The old weeklyHistory held demo numbers, so it is dropped.
  return state;
}
