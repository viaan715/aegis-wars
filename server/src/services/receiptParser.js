import { getAllRecipes } from '../data/recipeStore.js';

const NOT_AN_ITEM =
  /\b(sub\s?total|total|tax|cash|change|visa|master\s?card|debit|credit|amex|balance|savings?|saved|discount|coupon|tender|payment|amount|loyalty|points|deposit|approved|auth|refund)\b/i;
const PRICE_AT_END = /^(.*?[a-z].*?)[\s.]+\$?\s?(\d{1,4}[.,]\d{2})(?!\s*-)\s*[a-z*]{0,2}$/i;
const SIZE = /\b(\d+(?:\.\d+)?)\s?(gal|qt|pt|fl oz|oz|lbs?|kg|g|ml|l)\b/;
const UNITS = { gal: 'gallon', qt: 'quart', pt: 'pint', lbs: 'lb' };
const LOCATIONS = { dairy: 'fridge', meat: 'fridge', seafood: 'fridge', produce: 'fridge', frozen: 'freezer' };

export const words = (text) =>
  text
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .split(/[^a-z]+/)
    .filter(Boolean)
    .map((w) => w.replace(/(oes|ies|s)$/, (end) => ({ oes: 'o', ies: 'y', s: '' })[end]));

const knownIngredients = new Map();
for (const recipe of getAllRecipes()) {
  for (const ing of recipe.ingredients) {
    if (!knownIngredients.has(ing.name)) knownIngredients.set(ing.name, { ...ing, words: words(ing.name) });
  }
}

/** The recipe ingredient whose every word appears in the text; the longest name wins. */
export function matchIngredient(text) {
  const have = new Set(words(text));
  let best = null;
  for (const ing of knownIngredients.values()) {
    if (ing.words.every((w) => have.has(w)) && (!best || ing.words.length > best.words.length)) best = ing;
  }
  return best;
}

function findDate(text) {
  let year, month, day;
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  const us = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2}|\d{2})\b/);
  if (iso) [, year, month, day] = iso;
  else if (us) [, month, day, year] = us;
  else return null;
  if (year.length === 2) year = `20${year}`;
  if (Number(month) < 1 || Number(month) > 12 || Number(day) < 1 || Number(day) > 31) return null;
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

/**
 * Turns the text read off a receipt photo into a draft the person checks before
 * saving. Unrecognised lines are dropped rather than guessed at.
 */
export function parseReceipt(text) {
  const lines = text
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const store = lines.find((l) => (l.match(/[a-z]/gi) || []).length >= 3 && !PRICE_AT_END.test(l)) || '';
  let total = null;
  const items = [];

  for (const line of lines) {
    const match = line.match(PRICE_AT_END);
    if (!match) continue;
    const price = Number(match[2].replace(',', '.'));
    if (/\btotal\b/i.test(line) && !/sub\s?-?total|saving|tax/i.test(line)) total = price;
    // "2 @ 1.99" lines explain the price of a neighbouring item.
    if (NOT_AN_ITEM.test(line) || line.includes('@')) continue;

    let name = match[1].replace(/\b\d{4,}\b/g, ' ').replace(/\s+/g, ' ').trim();
    const size = name.toLowerCase().match(SIZE);
    let quantity = 1;
    const count = size?.index !== 0 && name.match(/^(\d{1,2})\s*x?\s+(?=[a-z])/i);
    if (count && Number(count[1]) > 0) {
      quantity = Number(count[1]);
      name = name.slice(count[0].length);
    }
    name = name.replace(/^[^a-z0-9]+|[^a-z0-9%)]+$/gi, '').toLowerCase();
    if ((name.match(/[a-z]/g) || []).length < 3) continue;

    const known = matchIngredient(name);
    const countable = known?.unit === 'each';
    const packOf = countable && name.match(/\b(\d{1,2})\s?(ct|count|pk|pack)\b/);
    if (packOf) quantity *= Number(packOf[1]);
    const sized = size && known && !countable;
    if (sized) quantity *= Number(size[1]);
    items.push({
      name: known ? known.name : name,
      printedAs: name,
      quantity,
      // Without a size, a receipt shows packages, so only countable things keep the recipe's unit.
      unit: countable ? 'each' : sized ? (UNITS[size[2]] ?? size[2]) : 'package',
      price,
      location: /\bfrozen\b|ice cream/.test(name) ? 'freezer' : LOCATIONS[known?.category] || 'pantry',
    });
  }

  return { store, purchasedOn: findDate(text), total, items };
}
