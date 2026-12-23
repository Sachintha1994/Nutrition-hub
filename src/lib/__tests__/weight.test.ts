import { emptyState, migrate } from '../dailyLog';
import { inRange, listWeights, setWeight, shiftKey, weightChart } from '../weight';

const log = (weights: Record<string, number>) =>
  Object.entries(weights).reduce((state, [key, kg]) => setWeight(state, key, kg), emptyState());

test('one weight a day is kept, sorted by date', () => {
  const state = setWeight(log({ '2027-01-01': 71, '2026-12-30': 72 }), '2026-12-30', 72.4);
  expect(listWeights(state)).toEqual([
    { key: '2026-12-30', kg: 72.4 },
    { key: '2027-01-01', kg: 71 },
  ]);
});

test('the profile weight follows the newest entry, not the last one typed', () => {
  let state = log({ '2026-12-23': 70, '2026-12-20': 73 });
  expect(state.userProfile.weight).toBe(70);
  state = setWeight(state, '2026-12-23', null);
  expect(state.userProfile.weight).toBe(73);
  state = setWeight(state, '2026-12-20', null);
  expect(state.userProfile.weight).toBeNull();
});

test('data saved before the weight log opens with an empty one and keeps its weight', () => {
  const { weights, ...old } = emptyState();
  const saved = { ...old, setupDone: true, userProfile: { ...old.userProfile, weight: 68 } };
  const state = migrate(JSON.parse(JSON.stringify(saved)), new Date());
  expect(state.weights).toEqual({});
  expect(state.userProfile.weight).toBe(68);
});

test('logged weights survive a save and load', () => {
  const state = log({ '2026-12-23': 70.5 });
  expect(migrate(JSON.parse(JSON.stringify(state)), new Date())).toEqual(state);
});

test('a range counts back from today and includes it', () => {
  const entries = listWeights(log({ '2026-11-23': 72, '2026-11-24': 71, '2026-12-23': 70 }));
  expect(inRange(entries, 'month', '2026-12-23').map((e) => e.key)).toEqual(['2026-11-24', '2026-12-23']);
  expect(inRange(entries, 'all', '2026-12-23')).toHaveLength(3);
});

test('shiftKey crosses a year end', () => {
  expect(shiftKey('2027-01-01', -1)).toBe('2026-12-31');
});

describe('weightChart', () => {
  test('points are spaced by date, and everything stays inside the chart', () => {
    const { points, ticks, targetY } = weightChart(
      listWeights(log({ '2026-12-01': 74, '2026-12-02': 73.5, '2026-12-11': 72 })),
      70
    );
    expect(points.map((p) => p.x)).toEqual([0, 0.1, 1]);
    for (const y of [...points.map((p) => p.y), ...ticks.map((t) => t.y), targetY!]) {
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
    }
    expect(points[0].y).toBeGreaterThan(points[2].y);
    expect(ticks.length).toBeLessThanOrEqual(6);
  });

  test('a single entry sits in the middle', () => {
    const { points } = weightChart([{ key: '2026-12-23', kg: 70 }], null);
    expect(points[0].x).toBe(0.5);
    expect(points[0].y).toBeCloseTo(0.5);
  });

  test('a far target is left out so the line keeps its shape', () => {
    const entries = listWeights(log({ '2026-12-01': 95, '2026-12-20': 94 }));
    expect(weightChart(entries, 70).targetY).toBeNull();
    expect(weightChart(entries, 90).targetY).not.toBeNull();
  });
});
