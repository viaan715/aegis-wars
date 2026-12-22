import db from '#db';
import { findRecipesWithExtra } from '../data/recipeStore.js';
import { getCustomRecipesForUser } from './customRecipes.js';
import { words } from './receiptParser.js';

const MEALS = ['breakfast', 'lunch', 'dinner'];
const IDEAS_PER_MEAL = 3;

// Words that don't change what a food is to a cook: "onion" at home will do for "yellow onion".
const LOOSE = new Set(
  `baby bell boneless breast canned cheese cherry ciabatta cooked diced dried extra fillet firm fresh greek kalamata large
   mixed organic red rolled romaine shredded sirloin skinless sliced thigh unsweetened virgin whole yellow`.split(/\s+/)
);

/** Two names with the same result are the same food. */
export function foodKey(name) {
  const all = words(name.toLowerCase().replace('cream cheese', 'creamcheese')); // or it would be "cream"
  const kept = all.filter((w) => !LOOSE.has(w));
  return (kept.length ? kept : all).sort().join(' ');
}

/** What the recipe still needs, for this many people. Food at home in another unit (a package, 2 cups) counts as enough. */
function missingFor(recipe, people, atHome) {
  return recipe.ingredients.flatMap(({ name, quantity, unit }) => {
    const here = atHome.get(foodKey(name)) ?? [];
    if (here.some((s) => s.unit.toLowerCase() !== unit.toLowerCase())) return [];
    const short = (quantity * people) / recipe.baseServings - here.reduce((sum, s) => sum + s.quantity, 0);
    return short > 0.01 ? [{ name, unit, quantity: short }] : [];
  });
}

/** The breakfasts, lunches and dinners that use the most of what is at home, best first. */
export function getMealIdeas(kitchen) {
  const atHome = new Map();
  for (const item of db.prepare('SELECT * FROM pantry_items WHERE user_id = ? AND quantity > 0').all(kitchen.id)) {
    const key = foodKey(item.ingredient_name);
    atHome.set(key, [...(atHome.get(key) ?? []), item]);
  }
  const diets = JSON.parse(kitchen.diet_restrictions);
  const customRecipes = getCustomRecipesForUser(kitchen.id);

  return Object.fromEntries(
    MEALS.map((mealType) => [
      mealType,
      findRecipesWithExtra({ mealType, diets }, customRecipes)
        .map((recipe) => ({ recipe, missing: missingFor(recipe, kitchen.household_size, atHome) }))
        .map((idea) => ({ ...idea, have: idea.recipe.ingredients.length - idea.missing.length }))
        .filter((idea) => idea.have > 0)
        .sort((a, b) => b.have / b.recipe.ingredients.length - a.have / a.recipe.ingredients.length || b.have - a.have)
        .slice(0, IDEAS_PER_MEAL),
    ])
  );
}
