import { parseScan, scanFood, scannedNutrition } from '../foodScan';

const rice = { name: 'Rice', grams: 200, calories: 260, protein: 5, carbs: 56, fats: 1 };
const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
  jest.useRealTimers();
});

const answer = (status: number, body: string) => {
  globalThis.fetch = jest.fn(async () => new Response(body, { status })) as any;
};
const scan = () => scanFood('https://scan.test/scan', btoa('photo'), new AbortController().signal);

test('parseScan drops foods it cannot use', () => {
  const reply = {
    name: ' Rice and curry ',
    foods: [rice, { ...rice, name: ' ' }, { ...rice, grams: 0 }, { ...rice, calories: -1 }, { ...rice, fats: null }, null],
  };
  expect(parseScan(reply)).toEqual({ name: 'Rice and curry', foods: [rice] });
});

test('parseScan tells an empty plate from a broken reply', () => {
  expect(parseScan({ name: '', foods: [] })).toEqual({ name: '', foods: [] });
  expect(parseScan({ error: 'ai_failed' })).toBeNull();
  expect(parseScan(null)).toBeNull();
});

test('scannedNutrition follows the corrected weight', () => {
  expect(scannedNutrition(rice, 100)).toEqual({ calories: 130, protein: 2.5, carbs: 28, fats: 0.5 });
});

test('scanFood sends the photo as bytes', async () => {
  answer(200, JSON.stringify({ name: 'Rice', foods: [rice] }));
  await expect(scan()).resolves.toEqual({ name: 'Rice', foods: [rice] });
  const [, options] = (globalThis.fetch as jest.Mock).mock.calls[0];
  expect(Array.from(options.body)).toEqual(Array.from('photo', (char) => char.charCodeAt(0)));
});

test('scanFood says what went wrong', async () => {
  answer(429, '{}');
  await expect(scan()).rejects.toMatchObject({ problem: 'limit' });
  answer(502, '{}');
  await expect(scan()).rejects.toMatchObject({ problem: 'failed' });
  answer(200, 'not json');
  await expect(scan()).rejects.toMatchObject({ problem: 'failed' });
  globalThis.fetch = jest.fn(async () => Promise.reject(new TypeError('Network request failed'))) as any;
  await expect(scan()).rejects.toMatchObject({ problem: 'offline' });
});

test('scanFood gives up after a minute', async () => {
  jest.useFakeTimers();
  globalThis.fetch = jest.fn(
    (_url, { signal }) =>
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))))
  ) as any;
  const result = expect(scan()).rejects.toMatchObject({ problem: 'failed' });
  jest.advanceTimersByTime(60_000);
  await result;
});
