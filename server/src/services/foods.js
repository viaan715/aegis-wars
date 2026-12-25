import { getAllRecipes } from '../data/recipeStore.js';
import { words } from './receiptParser.js';

// Words that don't change what a food is to a cook: "onion" at home will do for "yellow onion".
const LOOSE = new Set(
  `baby bell boneless breast canned cheese cherry ciabatta cooked diced dried extra fillet firm fresh greek kalamata large
   mixed organic red rolled romaine shredded sirloin skinless sliced thigh unsweetened virgin whole yellow`.split(/\s+/)
);

const nameWords = (name) => words(name.toLowerCase().replace('cream cheese', 'creamcheese')); // or it would be "cream"
const join = (list, name) => list.sort().join(' ') || name.trim().toLowerCase(); // names in another alphabet have no words
const plainName = (name) => join(nameWords(name), name);

/** Two names with the same result are the same food to a cook. */
export function foodKey(name) {
  const all = nameWords(name);
  const kept = all.filter((w) => !LOOSE.has(w));
  return join(kept.length ? kept : all, name);
}

const inRecipes = new Set(getAllRecipes().flatMap((r) => r.ingredients.map((i) => plainName(i.name))));

/** Stricter, for not buying something: thighs at home don't replace chicken breast, because recipes ask for both. */
export function covers(atHome, wanted) {
  const name = plainName(atHome);
  return name === plainName(wanted) || (foodKey(atHome) === foodKey(wanted) && !inRecipes.has(name));
}

const SIZES = [
  { tsp: 1, tbsp: 3, 'fl oz': 6, stick: 24, cup: 48, pint: 96, quart: 192, gallon: 768, ml: 0.2029, l: 202.9 },
  { oz: 1, lb: 16, g: 0.035274, kg: 35.274 },
  { each: 1, dozen: 12 },
];
const SHORT = {
  teaspoon: 'tsp', tablespoon: 'tbsp', 'fluid ounce': 'fl oz', floz: 'fl oz', pt: 'pint', qt: 'quart', gal: 'gallon',
  milliliter: 'ml', millilitre: 'ml', liter: 'l', litre: 'l', ounce: 'oz', pound: 'lb', gram: 'g', kilogram: 'kg',
  piece: 'each', pc: 'each', '': 'each',
};

function unitName(unit) {
  const name = unit.trim().toLowerCase().replace(/\./g, '').replace(/s$/, '');
  return SHORT[name] ?? name;
}

/** The same amount in another unit, or null when they can't be compared (a package and 2 cups). */
export function convert(quantity, from, to) {
  const [a, b] = [unitName(from), unitName(to)];
  if (a === b) return quantity;
  const sizes = SIZES.find((s) => a in s && b in s);
  return sizes ? (quantity * sizes[a]) / sizes[b] : null;
}

// Biggest first, each with the least of it worth writing down.
const SHOPPING_UNITS = { tsp: [['cup', 0.25], ['tbsp', 1], ['tsp', 0]], oz: [['lb', 1], ['oz', 0]] };
SHOPPING_UNITS.tbsp = SHOPPING_UNITS.cup = SHOPPING_UNITS.tsp;
SHOPPING_UNITS.lb = SHOPPING_UNITS.oz;
const MEASURES = [0, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1];
const NEARLY = 0.01;

/** How to write it on a shopping list: 14 tbsp is 1 cup, half an onion is 1 onion. */
export function toShop(quantity, unit) {
  const units = SHOPPING_UNITS[unitName(unit)];
  if (!units) return { quantity: Math.ceil(quantity - NEARLY), unit };
  const [bigger] = units.find(([u, least]) => convert(quantity, unit, u) >= least - NEARLY);
  const amount = convert(quantity, unit, bigger);
  const whole = Math.floor(amount);
  const part = MEASURES.find((m) => m >= amount - whole - NEARLY);
  return { quantity: Math.round((whole + part) * 100) / 100, unit: bigger };
}
