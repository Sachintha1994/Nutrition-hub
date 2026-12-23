import { macrosFor, parseField } from '../profile';

test('goals must be whole numbers inside the limits', () => {
  expect(parseField('goalCalories', '1800')).toBe(1800);
  expect(parseField('goalCalories', '2')).toBeUndefined();
  expect(parseField('goalCalories', '99999')).toBeUndefined();
  expect(parseField('goalCalories', '')).toBeUndefined();
  expect(parseField('goalCalories', '18x')).toBeUndefined();
  expect(parseField('goalFats', '0')).toBe(0);
});

test('weight can be left empty and accepts a decimal comma', () => {
  expect(parseField('weight', ' ')).toBeNull();
  expect(parseField('weight', '68,5')).toBe(68.5);
  expect(parseField('weight', '5')).toBeUndefined();
});

test('macros add up to the calorie goal', () => {
  for (const diet of ['balanced', 'highprotein', 'keto', 'vegan'] as const) {
    const m = macrosFor(2000, diet);
    const total = m.goalProtein * 4 + m.goalCarbs * 4 + m.goalFats * 9;
    expect(Math.abs(total - 2000)).toBeLessThan(10);
  }
});
