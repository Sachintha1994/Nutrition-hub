/** Sends a food photo to the scan server and checks what comes back. */
import { scaleNutrition, type Nutrition } from '@/lib/foodSearch';

export interface ScannedFood extends Nutrition {
  name: string;
  /** The estimated weight. The nutrition values are for this much. */
  grams: number;
}

export interface FoodScan {
  name: string;
  foods: ScannedFood[];
}

export type ScanProblem = 'offline' | 'limit' | 'failed';

export class ScanError extends Error {
  constructor(readonly problem: ScanProblem) {
    super(problem);
  }
}

const TIMEOUT_MS = 60_000;
const NUMBERS = ['calories', 'protein', 'carbs', 'fats'] as const;

/** Keeps only foods with a name, a weight and sensible numbers. Null when the reply isn't a scan. */
export function parseScan(reply: any): FoodScan | null {
  if (!Array.isArray(reply?.foods)) return null;
  const foods = reply.foods
    .filter(
      (food: any) =>
        typeof food?.name === 'string' &&
        food.name.trim() &&
        Number.isFinite(food.grams) &&
        food.grams > 0 &&
        NUMBERS.every((key) => Number.isFinite(food[key]) && food[key] >= 0)
    )
    .map(({ name, grams, calories, protein, carbs, fats }: ScannedFood) => ({
      name: name.trim(),
      grams,
      calories,
      protein,
      carbs,
      fats,
    }));
  const name = typeof reply.name === 'string' ? reply.name.trim() : '';
  return { name: name || foods[0]?.name || '', foods };
}

/** The nutrition in `grams` of a scanned food. */
export const scannedNutrition = (food: ScannedFood, grams: number): Nutrition =>
  scaleNutrition(food, grams / food.grams);

export async function scanFood(url: string, jpegBase64: string, signal: AbortSignal): Promise<FoodScan> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort);
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    abort();
  }, TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg' },
      body: Uint8Array.from(atob(jpegBase64), (char) => char.charCodeAt(0)),
      signal: controller.signal,
    });
    if (response.status === 429) throw new ScanError('limit');
    const scan = response.ok ? parseScan(await response.json().catch(() => null)) : null;
    if (!scan) throw new ScanError('failed');
    return scan;
  } catch (error) {
    if (error instanceof ScanError) throw error;
    throw new ScanError(timedOut ? 'failed' : 'offline');
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}
