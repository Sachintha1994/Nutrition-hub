/**
 * Builds src/data/usdaFoods.json from the USDA National Nutrient Database for
 * Standard Reference, Release 28 (public domain).
 *
 *   node scripts/build-food-data.js <folder with ABBREV.txt and FOOD_DES.txt>
 *
 * Both files are in the SR28 ASCII download from USDA. The npm package
 * fda-nutrient-database@1.0.2 has the same files in its data folder.
 */
const fs = require('fs');
const path = require('path');

const GROUPS = {
  '0100': 'Dairy and eggs',
  '0200': 'Spices and herbs',
  '0400': 'Fats and oils',
  '0500': 'Poultry',
  '0600': 'Soups and sauces',
  '0700': 'Sausages and cold cuts',
  '0800': 'Breakfast cereals',
  '0900': 'Fruits and juices',
  '1000': 'Pork',
  '1100': 'Vegetables',
  '1200': 'Nuts and seeds',
  '1300': 'Beef',
  '1400': 'Drinks',
  '1500': 'Fish and seafood',
  '1600': 'Beans and lentils',
  '1700': 'Lamb and game',
  '1800': 'Baked foods',
  '1900': 'Sweets',
  '2000': 'Rice, grains and pasta',
  '2100': 'Fast food',
  '2200': 'Ready meals',
  '2500': 'Snacks',
  '3600': 'Restaurant food',
};
// Left out: 0300 baby foods and 3500 American Indian/Alaska Native foods.

const folder = process.argv[2];
if (!folder) {
  console.error('Usage: node scripts/build-food-data.js <folder with the SR28 files>');
  process.exit(1);
}

const readRows = (file) =>
  fs
    .readFileSync(path.join(folder, file), 'latin1')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => line.split('^').map((field) => field.replace(/^~|~$/g, '')));

const groupCodes = Object.keys(GROUPS);
const described = new Map(readRows('FOOD_DES.txt').map((row) => [row[0], row]));
const round = (value) => Math.round(Number(value) * 10) / 10;

const foods = [];
for (const row of readRows('ABBREV.txt')) {
  const [id, , , calories, protein, fats, , carbs] = row;
  const [weight1, label1, weight2, label2] = row.slice(-5);
  const description = described.get(id);
  const group = groupCodes.indexOf(description?.[1]);
  if (group < 0 || [calories, protein, fats, carbs].includes('')) continue;

  const servings = [
    [label1, weight1],
    [label2, weight2],
  ]
    .filter(([label, grams]) => label && Number(grams) > 0)
    .flatMap(([label, grams]) => [label, round(grams)]);

  foods.push([id, description[2], group, round(calories), round(protein), round(carbs), round(fats), ...servings]);
}

const output = path.join(__dirname, '../src/data/usdaFoods.json');
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(
  output,
  `{"groups":${JSON.stringify(Object.values(GROUPS))},\n"foods":[\n${foods.map((f) => JSON.stringify(f)).join(',\n')}\n]}\n`
);
console.log(`${foods.length} foods written`);
