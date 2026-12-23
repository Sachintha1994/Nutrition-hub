import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState as NativeAppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  dayKey,
  emptyState,
  getCalendar,
  getDay,
  getStreak,
  getTrackedDays,
  getUsualFoods,
  migrate,
  restoreMeal,
  updateDay,
  updateProfile as applyProfile,
  type CalendarDay,
  type CustomFood,
  type MealLog,
  type MealType,
  type StoredState,
  type UserProfile,
} from '@/lib/dailyLog';
import { listWeights, setWeight, type WeightEntry } from '@/lib/weight';

export type { CustomFood, MealLog, UserProfile } from '@/lib/dailyLog';

// The app's first name. Changing the key would lose what people have saved.
const STORAGE_KEY = 'nutriscan_state';
const CALENDAR_DAYS = 35;

export interface AppState {
  /** False until the person has set their own goals. */
  setupDone: boolean;
  userProfile: UserProfile;
  /** Today's meals, water and cardio. */
  logs: MealLog[];
  waterLogged: number;
  activeBurn: number;
  /** The last 35 days, oldest first; the last entry is today. */
  calendar: CalendarDay[];
  /** How many of those days the person has been using the app for. */
  trackedDays: number;
  streak: number;
  /** Foods the person saved, newest first. */
  customFoods: CustomFood[];
  /** What the person often has at each meal, most often first. */
  usualFoods: Record<MealType, MealLog[]>;
  /** Every logged weight, oldest first. */
  weights: WeightEntry[];
}

function useAppStateStore() {
  const [stored, setStored] = useState<StoredState>(emptyState);
  const [today, setToday] = useState(() => dayKey(new Date()));
  const [loading, setLoading] = useState(true);

  // The newest state, so quick taps build on each other instead of on a stale render.
  const latest = useRef(stored);
  const loaded = useRef<Promise<void> | null>(null);
  const lastSave = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    loaded.current = (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          latest.current = migrate(JSON.parse(saved), new Date());
          setStored(latest.current);
        }
      } catch (e) {
        console.error('Failed to load storage state', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Move to the new day at midnight, or when the app comes back to the front.
  useEffect(() => {
    const refresh = () => setToday(dayKey(new Date()));
    const timer = setInterval(refresh, 30_000);
    const subscription = NativeAppState.addEventListener('change', refresh);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  const commit = async (change: (state: StoredState, key: string) => StoredState) => {
    await loaded.current;
    const key = dayKey(new Date());
    const next = change(latest.current, key);
    latest.current = next;
    setToday(key);
    setStored(next);
    lastSave.current = lastSave.current.then(async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (e) {
        console.error('Failed to save storage state', e);
      }
    });
    await lastSave.current;
  };

  /** Resolves to the saved meal, so it can be undone. */
  const logMeal = async (
    name: string,
    category: string,
    calories: number,
    protein: number,
    carbs: number,
    fats: number,
    portion: number,
    mealType: MealType
  ): Promise<MealLog> => {
    const now = new Date();
    const meal: MealLog = {
      id: 'log_' + now.getTime(),
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      name,
      category,
      calories: Math.round(calories),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fats: Math.round(fats),
      portion,
      type: mealType,
    };
    await commit((s, key) => updateDay(s, key, (day) => ({ logs: [...day.logs, meal] })));
    return meal;
  };

  /** Deletes from today, unless a date is given. */
  const deleteMeal = (logId: string, date?: string) =>
    commit((s, key) =>
      updateDay(s, date ?? key, (day) => ({ logs: day.logs.filter((meal) => meal.id !== logId) }))
    );

  const undoDeleteMeal = (meal: MealLog, date: string) =>
    commit((s) => updateDay(s, date, (day) => ({ logs: restoreMeal(day, meal) })));

  /** Adds ml of water, or takes it away. Never goes below 0. Changes today, unless a date is given. */
  const changeWater = (ml: number, date?: string) =>
    commit((s, key) =>
      updateDay(s, date ?? key, (day) => ({ waterLogged: Math.max(0, day.waterLogged + ml) }))
    );

  /** Adds burned calories, or takes them away. Never goes below 0. Changes today, unless a date is given. */
  const changeCardio = (kcal: number, date?: string) =>
    commit((s, key) =>
      updateDay(s, date ?? key, (day) => ({ activeBurn: Math.max(0, day.activeBurn + kcal) }))
    );

  const updateProfile = (profile: Partial<UserProfile>) =>
    commit((s, key) => applyProfile(s, key, profile));

  const completeSetup = (profile: UserProfile) =>
    commit((s, key) => {
      const next = { ...applyProfile(s, key, profile), setupDone: true };
      return profile.weight ? setWeight(next, key, profile.weight) : next;
    });

  /** Saves the weight for one day, replacing what that day had. */
  const logWeight = (date: string, kg: number) => commit((s) => setWeight(s, date, kg));

  const deleteWeight = (date: string) => commit((s) => setWeight(s, date, null));

  /** Erases everything on the phone. Resolves to false if the storage could not be cleared. */
  const deleteAllData = async (): Promise<boolean> => {
    await loaded.current;
    // Earlier saves finish first, so none of them can write the data back.
    await lastSave.current;
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error('Failed to delete storage state', e);
      return false;
    }
    latest.current = emptyState();
    setStored(latest.current);
    return true;
  };

  const resetDailyLogs = () =>
    commit((s, key) => updateDay(s, key, () => ({ logs: [], waterLogged: 0, activeBurn: 0 })));

  const addCustomFood = async (food: Omit<CustomFood, 'id'>): Promise<CustomFood> => {
    const saved = { ...food, id: 'food_' + Date.now() };
    await commit((s) => ({ ...s, customFoods: [saved, ...s.customFoods] }));
    return saved;
  };

  const deleteCustomFood = (foodId: string) =>
    commit((s) => ({ ...s, customFoods: s.customFoods.filter((food) => food.id !== foodId) }));

  const state = useMemo<AppState>(() => {
    const { logs, waterLogged, activeBurn } = getDay(stored, today);
    return {
      setupDone: stored.setupDone,
      userProfile: stored.userProfile,
      logs,
      waterLogged,
      activeBurn,
      calendar: getCalendar(stored, today, CALENDAR_DAYS),
      trackedDays: getTrackedDays(stored, today, CALENDAR_DAYS),
      streak: getStreak(stored, today),
      customFoods: stored.customFoods,
      usualFoods: getUsualFoods(stored, today),
      weights: listWeights(stored),
    };
  }, [stored, today]);

  return {
    state,
    loading,
    logMeal,
    deleteMeal,
    undoDeleteMeal,
    changeWater,
    changeCardio,
    updateProfile,
    completeSetup,
    logWeight,
    deleteWeight,
    deleteAllData,
    resetDailyLogs,
    addCustomFood,
    deleteCustomFood,
  };
}

type AppStateStore = ReturnType<typeof useAppStateStore>;

const AppStateContext = createContext<AppStateStore | null>(null);

/** Wrap the app once so every tab shares the same state instance. */
export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const store = useAppStateStore();
  return React.createElement(AppStateContext.Provider, { value: store }, children);
}

export function useAppState(): AppStateStore {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside <AppStateProvider>');
  }
  return ctx;
}
