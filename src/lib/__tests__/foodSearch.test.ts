import { parseAmount, scaleNutrition, searchFoods } from '../foodSearch';

const first = (query: string) => searchFoods(query)[0]?.name;

test('the food list has the USDA values', () => {
  const banana = searchFoods('bananas raw')[0];
  expect(banana).toMatchObject({ id: '09040', calories: 89, protein: 1.1, carbs: 22.8, fats: 0.3 });
  expect(banana.servings).toContainEqual({ label: '1 cup, mashed', grams: 225 });
});

test.each([
  ['banana', /^Bananas, raw$/],
  ['egg', /^Egg, whole/],
  ['rice', /^Rice, .*cooked/],
  ['chicken breast', /^Chicken, .*breast, .*roasted/],
  ['strawberry', /^Strawberries, raw$/],
  ['dhal', /^Lentils/],
  ['brinjal', /^Eggplant/],
  ['PRAWNS', /shrimp/],
])('%s finds an everyday food first', (query, expected) => {
  expect(first(query)).toMatch(expected);
});

test('every word must match, in any order', () => {
  const names = searchFoods('cooked lentils').map((food) => food.name.toLowerCase());
  expect(names.length).toBeGreaterThan(0);
  expect(names.every((name) => name.includes('lentil') && name.includes('cooked'))).toBe(true);
});

test('empty, very short and unknown searches give nothing', () => {
  expect(searchFoods('')).toEqual([]);
  expect(searchFoods('a')).toEqual([]);
  expect(searchFoods('zzzzqq')).toEqual([]);
});

test('typed amounts accept a decimal comma and reject text', () => {
  expect(parseAmount('1,5')).toBe(1.5);
  expect(parseAmount(' 150 ')).toBe(150);
  expect(parseAmount('-5')).toBe(0);
  expect(parseAmount('abc')).toBe(0);
  expect(parseAmount('')).toBe(0);
});

test('nutrition scales with the amount', () => {
  const [banana] = searchFoods('bananas raw');
  expect(scaleNutrition(banana, 1.5).calories).toBeCloseTo(133.5);
});
