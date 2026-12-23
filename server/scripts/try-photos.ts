/**
 * Runs your own food photos through several models, to choose the one the server uses.
 * Put JPEG files in server/photos. To score them, add the real calories to the file name
 * after an underscore, such as kottu_850.jpg. Each photo is one paid request per model.
 *
 *   npm run try-photos
 *   npm run try-photos -- claude-haiku-5-5 claude-sonnet-5-6
 */
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import Anthropic from '@anthropic-ai/sdk';

import { scanPhoto } from '../src/scan.ts';

/** USD per million tokens, input and output. Checked December 2026. */
const PRICES: Record<string, [number, number]> = {
  'claude-haiku-5-5': [0.1, 0.5],
  'claude-sonnet-5-6': [2, 10],
  'claude-opus-5-6': [4, 20],
};

const folder = join(import.meta.dirname, '../photos');
mkdirSync(folder, { recursive: true });
const models = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(PRICES);
const photos = readdirSync(folder).filter((file) => /\.jpe?g$/i.test(file));
if (photos.length === 0) {
  console.log(`Put some JPEG food photos in ${folder} first.`);
  process.exit(1);
}
const client = new Anthropic();

for (const model of models) {
  const errors: number[] = [];
  let cost = 0;
  let seconds = 0;
  let answered = 0;
  console.log(`\n${model}`);
  for (const file of photos) {
    const started = Date.now();
    try {
      const { scan, stopReason, usage } = await scanPhoto(client, model, readFileSync(join(folder, file)).toString('base64'));
      const [input, output] = PRICES[model] ?? [NaN, NaN];
      cost += (usage.input_tokens * input + usage.output_tokens * output) / 1e6;
      seconds += (Date.now() - started) / 1000;
      answered += 1;
      if (!scan) {
        console.log(`  ${file}: no answer (${stopReason})`);
        continue;
      }
      const calories = Math.round(scan.foods.reduce((sum, food) => sum + food.calories, 0));
      const real = Number(/_(\d+)\.jpe?g$/i.exec(file)?.[1]);
      if (real) errors.push(Math.abs(calories - real) / real);
      const foods = scan.foods.map((food) => `${food.name} ${Math.round(food.grams)} g`).join(', ');
      console.log(`  ${file}: ${calories} kcal${real ? ` (real ${real})` : ''}: ${foods}`);
    } catch (error) {
      console.log(`  ${file}: failed, ${error instanceof Error ? error.message : error}`);
    }
  }
  if (answered > 0) {
    const average = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;
    const error = errors.length ? `${Math.round(average(errors) * 100)}% average calorie error, ` : '';
    console.log(`  ${error}USD ${((cost / answered) * 1000).toFixed(2)} per 1,000 scans, ${(seconds / answered).toFixed(1)} s each`);
  }
}
