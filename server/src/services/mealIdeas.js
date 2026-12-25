import { findRecipesWithExtra } from '../data/recipeStore.js';
import { getCustomRecipesForUser } from './customRecipes.js';
import { convert, foodKey } from './foods.js';
import { getFoodAtHome } from './stock.js';

const MEALS = ['breakfast', 'lunch', 'dinner'];
const IDEAS_PER_MEAL = 3;

/** What the recipe still needs, for this many people. Food at home in a unit we can't compare (a package) counts as enough. */
function missingFor(recipe, people, atHome) {
  return recipe.ingredients.flatMap(({ name, quantity, unit }) => {
    const here = (atHome.get(foodKey(name)) ?? []).map((s) => convert(s.quantity, s.unit, unit));
    if (here.includes(null)) return [];
    const short = (quantity * people) / recipe.baseServings - here.reduce((sum, amount) => sum + amount, 0);
    return short > 0.01 ? [{ name, unit, quantity: short }] : [];
  });
}

/** The breakfasts, lunches and dinners that use the most of what is at home, best first. */
export function getMealIdeas(kitchen) {
  const atHome = getFoodAtHome(kitchen.id);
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
