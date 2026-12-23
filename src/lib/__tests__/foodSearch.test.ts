import sriLankan from '@/data/sriLankanFoods.json';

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
  ['milk', /^Milk, whole/],
  ['rice', /^Rice, .*cooked/],
  ['chicken breast', /^Chicken, .*breast, .*roasted/],
  ['strawberry', /^Strawberries, raw$/],
  ['lentils', /^Lentils/],
  ['aubergine', /^Eggplant/],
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

test.each([
  ['kiribath', 'Kiribath, red'],
  ['milk rice', 'Kiribath, red'],
  ['hoppers', 'Hoppers'],
  ['appa', 'Hoppers'],
  ['string hoppers', 'String hoppers, red'],
  ['indi appa', 'String hoppers, red'],
  ['kottu', 'Kottu'],
  ['koththu roti', 'Kottu'],
  ['pol sambol', 'Pol sambol'],
  ['pol roti', 'Pol roti'],
  ['parippu', 'Dhal curry, thick'],
  ['parippu wade', 'Wade, parippu'],
  ['parippu curry', 'Dhal curry, thick'],
  ['dhal', 'Dhal curry, thick'],
  ['kukul mas', 'Chicken curry'],
  ['wambatu', 'Brinjal curry'],
  ['polos', 'Polos curry'],
])('%s finds the Sri Lankan dish first', (query, expected) => {
  expect(first(query)).toBe(expected);
});

test('local words still find the plain USDA food', () => {
  const names = (query: string) => searchFoods(query).map((food) => food.name).join('\n');
  expect(names('dhal')).toMatch(/^Lentils/m);
  expect(names('brinjal')).toMatch(/^Eggplant/m);
  expect(names('biththara')).toMatch(/^Egg, whole/m);
  expect(names('isso')).toMatch(/shrimp/i);
});

test('only curries have a spoon serving', () => {
  expect(searchFoods('chicken curry')[0].servings[0]).toEqual({ label: '3 tablespoons', grams: 45 });
  expect(searchFoods('kottu')[0].servings).toEqual([]);
});

// Catches typing mistakes in the table: the energy must follow from the nutrients.
test.each(sriLankan.foods.map((food) => [food.name, food] as const))('%s adds up', (_name, food) => {
  const energy = 4 * food.protein + 4 * food.carbs + 9 * food.fats;
  expect(food.energy).toBeGreaterThan(energy * 0.9);
  expect(food.energy).toBeLessThan((energy + 2 * food.fibre) * 1.1);
  const weight = food.water + food.protein + food.carbs + food.fats + food.fibre;
  expect(weight).toBeGreaterThan(90);
  expect(weight).toBeLessThan(101);
});

test('Sri Lankan foods have their own ids', () => {
  expect(new Set(sriLankan.foods.map((food) => food.id)).size).toBe(sriLankan.foods.length);
});
