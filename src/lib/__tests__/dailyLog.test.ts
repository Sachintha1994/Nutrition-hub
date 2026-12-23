import {
  dayKey,
  emptyState,
  getCalendar,
  getDay,
  getStreak,
  getTrackedDays,
  getUsualFoods,
  mealTypeAt,
  migrate,
  restoreMeal,
  updateDay,
  updateProfile,
  type MealLog,
  type StoredState,
} from '../dailyLog';

const meal = (calories: number, id = 'log_1'): MealLog => ({
  id,
  time: '08:00',
  name: 'Meal',
  category: 'Test',
  calories,
  protein: 0,
  carbs: 0,
  fats: 0,
  portion: 1,
  type: 'lunch',
});

const withMeals = (days: Record<string, number>): StoredState =>
  Object.entries(days).reduce(
    (state, [key, calories]) => updateDay(state, key, () => ({ logs: [meal(calories)] })),
    emptyState()
  );

test('dayKey uses the local date on both sides of midnight', () => {
  expect(dayKey(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  expect(dayKey(new Date(2027, 0, 1, 0, 1))).toBe('2027-01-01');
});

test('a new day starts empty and the old day is kept', () => {
  let state = withMeals({ '2026-12-31': 700 });
  state = updateDay(state, '2026-12-31', () => ({ waterLogged: 500, activeBurn: 150 }));

  expect(getDay(state, '2027-01-01')).toMatchObject({ logs: [], waterLogged: 0, activeBurn: 0 });
  expect(getDay(state, '2026-12-31')).toMatchObject({ waterLogged: 500, activeBurn: 150 });
});

test('the calendar shows only recorded days, across a year end', () => {
  const week = getCalendar(withMeals({ '2026-12-30': 1800, '2027-01-01': 400 }), '2027-01-01', 7);

  expect(week.map((d) => d.key)).toEqual([
    '2026-12-26',
    '2026-12-27',
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
  ]);
  expect(week.map((d) => d.calories)).toEqual([0, 0, 0, 0, 1800, 0, 400]);
  expect(week.filter((d) => d.isCompleted).map((d) => d.key)).toEqual(['2026-12-30']);
});

test('a new install has no calories, completed days or streak', () => {
  const calendar = getCalendar(emptyState(), '2026-12-23', 35);
  expect(calendar).toHaveLength(35);
  expect(calendar.some((d) => d.hasMeals || d.isCompleted || d.calories > 0)).toBe(false);
  expect(getStreak(emptyState(), '2026-12-23')).toBe(0);
  expect(getTrackedDays(emptyState(), '2026-12-23', 35)).toBe(1);
});

test('the streak survives until a full day is missed', () => {
  const state = withMeals({ '2026-12-20': 500, '2026-12-22': 500, '2026-12-23': 500 });
  expect(getStreak(state, '2026-12-23')).toBe(2);
  expect(getStreak(state, '2026-12-24')).toBe(2);
  expect(getStreak(state, '2026-12-25')).toBe(0);
});

test('water alone does not count towards the streak', () => {
  const state = updateDay(emptyState(), '2026-12-23', () => ({ waterLogged: 250 }));
  expect(getStreak(state, '2026-12-23')).toBe(0);
});

test('deleting the only meal of today lowers the streak', () => {
  let state = withMeals({ '2026-12-22': 500, '2026-12-23': 500 });
  state = updateDay(state, '2026-12-23', () => ({ logs: [] }));
  expect(getStreak(state, '2026-12-23')).toBe(1);
});

test('a new goal applies to today but not to earlier days', () => {
  const state = updateProfile(
    withMeals({ '2026-12-22': 1600, '2026-12-23': 1600 }),
    '2026-12-23',
    { goalCalories: 3000 }
  );
  const [yesterday, today] = getCalendar(state, '2026-12-23', 2);
  expect(yesterday.isCompleted).toBe(true);
  expect(today.isCompleted).toBe(false);
});

test('tracked days count from the first record, up to the maximum', () => {
  const state = withMeals({ '2026-12-20': 500 });
  expect(getTrackedDays(state, '2026-12-23', 35)).toBe(4);
  expect(getTrackedDays(state, '2027-06-01', 35)).toBe(35);
});

describe('migrate', () => {
  const now = new Date(2026, 11, 23, 10);

  test('version 1 meals go to the day they were logged and demo numbers are dropped', () => {
    const first = new Date(2026, 11, 21, 9).getTime();
    const second = new Date(2026, 11, 22, 9).getTime();
    const state = migrate(
      {
        userProfile: { name: 'Sam', goalCalories: 1800 },
        logs: [meal(600, `log_${first}`), meal(700, `log_${second}`)],
        waterLogged: 750,
        activeBurn: 150,
        weeklyHistory: [1780, 2150, 1420, 1980, 1650, 1300],
        streak: 2,
        lastLoggedDate: new Date(second).toDateString(),
      },
      now
    );

    expect(getCalendar(state, '2026-12-23', 4).map((d) => d.calories)).toEqual([0, 600, 700, 0]);
    expect(getDay(state, '2026-12-22')).toMatchObject({ waterLogged: 750, activeBurn: 150 });
    expect(getDay(state, '2026-12-23').waterLogged).toBe(0);
    expect(state.userProfile).toMatchObject({ name: 'Sam', goalCalories: 1800, goalProtein: 125 });
  });

  test('version 2 data gains an empty custom food list', () => {
    const { customFoods, ...rest } = withMeals({ '2026-12-22': 500 });
    expect(migrate({ ...rest, version: 2 }, now)).toEqual({ ...rest, customFoods: [] });
  });

  test('current data comes back unchanged', () => {
    const food = { id: 'food_1', name: 'Kiribath', calories: 200, protein: 4, carbs: 35, fats: 5 };
    const state = { ...withMeals({ '2026-12-22': 500 }), customFoods: [food] };
    expect(migrate(JSON.parse(JSON.stringify(state)), now)).toEqual(state);
  });
});

test('the old sample profile is dropped and setup is asked for', () => {
  const old = migrate({ version: 3, userProfile: { name: 'Alex Carter', weight: 74 }, days: {} }, new Date());
  expect(old).toMatchObject({ setupDone: false, userProfile: { name: '', weight: null } });

  const own = migrate({ version: 3, userProfile: { name: 'Nimal', weight: 70 }, days: {} }, new Date());
  expect(own).toMatchObject({ setupDone: true, userProfile: { name: 'Nimal', weight: 70 } });
});

test('a finished setup without a name stays finished', () => {
  const saved = { ...emptyState(), setupDone: true };
  expect(migrate(JSON.parse(JSON.stringify(saved)), new Date()).setupDone).toBe(true);
});

test('a deleted meal goes back to its old place, once', () => {
  const day = { logs: [meal(100, 'log_1'), meal(300, 'log_3')], waterLogged: 0, activeBurn: 0, goalCalories: 2000 };
  const logs = restoreMeal(day, meal(200, 'log_2'));
  expect(logs.map(({ id }) => id)).toEqual(['log_1', 'log_2', 'log_3']);
  expect(restoreMeal({ ...day, logs }, meal(200, 'log_2'))).toHaveLength(3);
});

test('the suggested meal follows the time of day', () => {
  expect([7, 11, 16, 21].map(mealTypeAt)).toEqual(['breakfast', 'lunch', 'dinner', 'snack']);
});

describe('usual foods', () => {
  const log = (state: StoredState, key: string, change: Partial<MealLog>) =>
    updateDay(state, key, (day) => ({ logs: [...day.logs, { ...meal(100), ...change }] }));
  const names = (state: StoredState) => getUsualFoods(state, '2026-12-23').lunch.map(({ name }) => name);

  test('the food eaten on most days comes first, then the newest', () => {
    let state = log(emptyState(), '2026-12-19', { name: 'Kottu' });
    state = log(state, '2026-12-20', { name: 'Rice' });
    state = log(state, '2026-12-21', { name: 'Rice' });
    // Twice on one day is still one day.
    state = log(state, '2026-12-22', { name: 'Tea' });
    state = log(state, '2026-12-22', { name: 'Tea' });
    expect(names(state)).toEqual(['Rice', 'Tea', 'Kottu']);
  });

  test('a food comes back with the amount logged last', () => {
    let state = log(emptyState(), '2026-12-20', { name: 'Rice', portion: 1, calories: 130 });
    state = log(state, '2026-12-22', { name: 'rice ', portion: 2, calories: 260 });
    expect(getUsualFoods(state, '2026-12-23').lunch).toMatchObject([{ portion: 2, calories: 260 }]);
  });

  test('each meal has its own foods', () => {
    const state = log(emptyState(), '2026-12-22', { name: 'Kiribath', type: 'breakfast' });
    expect(getUsualFoods(state, '2026-12-23')).toMatchObject({ breakfast: [{ name: 'Kiribath' }], lunch: [] });
  });

  test('today and days over a month ago are left out', () => {
    let state = log(emptyState(), '2026-11-22', { name: 'Old' });
    state = log(state, '2026-11-23', { name: 'Just in' });
    state = log(state, '2026-12-23', { name: 'Today' });
    expect(names(state)).toEqual(['Just in']);
  });
});
