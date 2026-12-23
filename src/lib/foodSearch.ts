/** Offline search over the USDA and Sri Lankan food lists. All values are per 100 g. */
import sriLankan from '@/data/sriLankanFoods.json';
import data from '@/data/usdaFoods.json';

export interface Serving {
  label: string;
  grams: number;
}

export interface UsdaFood {
  id: string;
  name: string;
  group: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  servings: Serving[];
}

interface IndexedFood {
  food: UsdaFood;
  words: string[];
  /** Other names for the same food, such as "parippu" for dhal curry. */
  aka: string[];
  /** Taken off the score, so the foods people mean most often come first. */
  boost: number;
}

/** Words people use here that differ from the USDA names. Either word can match. */
const ALIASES: Record<string, string> = {
  aubergine: 'eggplant',
  biththara: 'egg',
  brinjal: 'eggplant',
  chilli: 'chili',
  courgette: 'zucchini',
  dal: 'lentil',
  dhal: 'lentil',
  isso: 'shrimp',
  parippu: 'lentil',
  prawn: 'shrimp',
  yoghurt: 'yogurt',
};

/** Plain, everyday versions of common foods. They come before other matches. */
const EVERYDAY = new Set([
  '01001', // Butter, salted
  '01009', // Cheese, cheddar
  '01077', // Milk, whole
  '01116', // Yogurt, plain, whole milk
  '01123', // Egg, whole, raw
  '01128', // Egg, fried
  '01129', // Egg, hard-boiled
  '04047', // Oil, coconut
  '05064', // Chicken breast, roasted
  '05098', // Chicken thigh, roasted
  '09003', // Apples, raw, with skin
  '09037', // Avocados, raw
  '09040', // Bananas, raw
  '09176', // Mangos, raw
  '09200', // Oranges, raw
  '09226', // Papayas, raw
  '11124', // Carrots, raw
  '11282', // Onions, raw
  '11367', // Potatoes, boiled without skin
  '11529', // Tomatoes, red, ripe, raw
  '12104', // Coconut meat, raw
  '14209', // Coffee, brewed
  '14355', // Tea, black, brewed
  '16070', // Lentils, cooked, boiled
  '18069', // Bread, white
  '18075', // Bread, whole-wheat
  '20037', // Rice, brown, long-grain, cooked
  '20045', // Rice, white, long-grain, cooked
]);

const toWords = (text: string): string[] =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const singular = (word: string): string => {
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 4 && word.endsWith('oes')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
};

/**
 * A tablespoon of curry is 15 g in the food atlas for Sri Lankan adults
 * (Jayawardena and Herath, 2017, CC BY 4.0). No source gives a weight for one
 * hopper, roti or plate of kottu, so those foods have no serving.
 */
const CURRY_SERVINGS: Serving[] = [
  { label: '3 tablespoons', grams: 45 },
  { label: '1 tablespoon', grams: 15 },
];
const CURRIES = 1;

const round = (value: number): number => Math.round(value * 10) / 10;

const sriLankanFoods = (): IndexedFood[] =>
  sriLankan.foods.map((row) => ({
    food: {
      id: row.id,
      name: row.name,
      group: sriLankan.groups[row.group],
      calories: round(row.energy),
      protein: round(row.protein),
      carbs: round(row.carbs),
      fats: round(row.fats),
      servings: row.group === CURRIES ? CURRY_SERVINGS : [],
    },
    words: toWords(row.name).map(singular),
    aka: toWords(row.aka).map(singular),
    boost: 15,
  }));

let index: IndexedFood[] | null = null;

/** Built on the first search, so it doesn't slow down opening the app. */
function getIndex(): IndexedFood[] {
  index ??= [...sriLankanFoods(), ...usdaFoods()];
  return index;
}

const usdaFoods = (): IndexedFood[] =>
  (data.foods as (string | number)[][]).map((row) => {
    const [id, name, group, calories, protein, carbs, fats, ...rest] = row;
    const servings: Serving[] = [];
    for (let i = 0; i < rest.length; i += 2) {
      servings.push({ label: String(rest[i]), grams: Number(rest[i + 1]) });
    }
    return {
      food: {
        id: String(id),
        name: String(name),
        group: data.groups[Number(group)],
        calories: Number(calories),
        protein: Number(protein),
        carbs: Number(carbs),
        fats: Number(fats),
        servings,
      },
      words: toWords(String(name)).map(singular),
      aka: [],
      boost: EVERYDAY.has(String(id)) ? 20 : 0,
    };
  });

/** Lower is better; null means the food does not have this word. */
function scoreWord(words: string[], aka: string[], token: string): number | null {
  const position = words.findIndex((word) => word.startsWith(token));
  if (position >= 0) return (position > 0 ? 6 : 0) + (words.includes(token) ? 0 : 4);
  if (aka.includes(token)) return 4;
  return aka.some((word) => word.startsWith(token)) ? 8 : null;
}

/** Lower is better; null means a query word is missing. */
function score({ food, words, aka, boost }: IndexedFood, query: string[]): number | null {
  let total = words.length - boost;
  for (const token of query) {
    let best = scoreWord(words, aka, token);
    const alias = ALIASES[token];
    if (best === null && alias) {
      const aliasScore = scoreWord(words, aka, alias);
      best = aliasScore === null ? null : aliasScore + 6;
    }
    if (best === null) return null;
    total += best;
  }
  // Brand names are written in capitals, such as "KELLOGG".
  if (/[A-Z]{3,}/.test(food.name)) total += 10;
  return total;
}

export function searchFoods(text: string, limit = 40): UsdaFood[] {
  const query = toWords(text).map(singular);
  if (query.join('').length < 2) return [];

  const matches: { food: UsdaFood; score: number }[] = [];
  for (const entry of getIndex()) {
    const value = score(entry, query);
    if (value !== null) matches.push({ food: entry.food, score: value });
  }
  return matches
    .sort((a, b) => a.score - b.score || a.food.name.localeCompare(b.food.name))
    .slice(0, limit)
    .map((match) => match.food);
}

/** Reads a typed amount. Accepts "1,5" as well as "1.5"; anything else is 0. */
export function parseAmount(text: string): number {
  const cleaned = text.trim().replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(cleaned) ? Number(cleaned) : 0;
}

export interface Nutrition {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export const scaleNutrition = (food: Nutrition, factor: number): Nutrition => ({
  calories: food.calories * factor,
  protein: food.protein * factor,
  carbs: food.carbs * factor,
  fats: food.fats * factor,
});
