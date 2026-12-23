import { amountHint, parseAmount, sipsToMl } from '../amounts';

test('sips become ml at 16 ml a sip', () => {
  expect([1, 5, 10].map(sipsToMl)).toEqual([16, 80, 160]);
});

test('only whole numbers within the limit are accepted', () => {
  expect(parseAmount('sips', ' 10 ')).toBe(10);
  expect(parseAmount('sips', '200')).toBe(200);
  expect(parseAmount('cardio', '237')).toBe(237);
  expect(parseAmount('sips', '')).toBeNull();
  for (const text of ['0', '-5', '2.5', '2,5', 'abc', '201']) expect(parseAmount('sips', text)).toBeUndefined();
  expect(parseAmount('cardio', '5001')).toBeUndefined();
  expect(amountHint('cardio')).toBe('Enter a whole number from 1 to 5000 kcal');
});
