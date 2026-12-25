import { findRecipesWithExtra, getRecipeByIdWithExtra } from '../data/recipeStore.js';
import { estimateRecipeCost } from './costEstimate.js';
import { foodKey } from './foods.js';

export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];
export const DAYS_PER_WEEK = 7;
export const TEMPLATES = ['variety', 'high-protein', 'lower-calorie', 'budget-friendly'];

// How many different meals a week gets, unless someone asks for variety. Seven of each made a list of 75 things to buy;
// this makes it about 35, and the same meal still comes back only after two or more others.
const DIFFERENT_MEALS = { breakfast: 3, lunch: 4, dinner: 5, snack: 3 };
// How much less likely a meal gets with every food it adds to the list.
const NEW_FOOD_IN_PLAN = 0.3;
const NEW_FOOD_IN_SWAP = 0.6; // milder, or asking again and again would go back and forth between the same two

function median(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/** Templates bias selection toward recipes matching a theme, relative to the
 * current candidate pool (not a hardcoded absolute threshold), and boost
 * rather than hard-exclude so a template can't empty out an already
 * diet-restricted pool. */
function templateMultiplier(recipe, pool, template) {
  if (!template) return 1;

  if (template === 'high-protein') {
    const ratio = recipe.nutrition.calories > 0 ? (recipe.nutrition.protein * 4) / recipe.nutrition.calories : 0;
    return ratio >= 0.3 ? 2.5 : 0.7;
  }

  if (template === 'lower-calorie') {
    const m = median(pool.map((r) => r.nutrition.calories));
    return recipe.nutrition.calories <= m ? 2 : 0.6;
  }

  if (template === 'budget-friendly') {
    const m = median(pool.map((r) => estimateRecipeCost(r)));
    return estimateRecipeCost(recipe) <= m ? 2 : 0.6;
  }

  return 1;
}

/** Picks a meal at random: favourites and thumbs-up more often, and those that need little besides `foods` (a Set of foodKeys). */
function weightedPick(pool, { favoriteIds, ratings, template, foods, newFood }) {
  const weights = pool.map((recipe) => {
    const favoriteBoost = favoriteIds.has(recipe.id) ? 3 : 1;
    const rating = ratings.get(recipe.id);
    const ratingMultiplier = rating === 1 ? 2 : rating === -1 ? 0.15 : 1;
    const toBuy = recipe.ingredients.filter((i) => !foods.has(foodKey(i.name))).length;
    return favoriteBoost * ratingMultiplier * templateMultiplier(recipe, pool, template) * newFood ** toBuy;
  });
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

/**
 * Builds a 7-day x {breakfast,lunch,dinner,snack} plan. It first picks a few different meals of each type, so they
 * share ingredients and use what is at home, then deals them out over the days. Slots with no recipe matching the
 * combined diet restrictions are returned with recipeId: null rather than silently violating a restriction the
 * user asked for.
 */
export function generatePlan({
  diets = [],
  favoriteRecipeIds = [],
  householdSize = 2,
  customRecipes = [],
  ratings = new Map(),
  template = null,
  atHome = [],
}) {
  const foods = new Set(atHome);
  const taste = { favoriteIds: new Set(favoriteRecipeIds), ratings, template, foods, newFood: NEW_FOOD_IN_PLAN };
  const chosen = Object.fromEntries(MEAL_TYPES.map((mealType) => [mealType, []]));

  for (let n = 0; n < DAYS_PER_WEEK; n += 1) {
    for (const mealType of MEAL_TYPES) {
      const meals = chosen[mealType];
      if (template !== 'variety' && n >= DIFFERENT_MEALS[mealType]) continue;
      const unused = findRecipesWithExtra({ mealType, diets }, customRecipes).filter((r) => !meals.includes(r));
      const wanted = unused.filter((r) => ratings.get(r.id) !== -1);
      const pool = wanted.length > 0 || meals.length > 0 ? wanted : unused; // better a repeat than a thumbs-down
      if (pool.length === 0) continue;
      const recipe = weightedPick(pool, taste);
      meals.push(recipe);
      for (const { name } of recipe.ingredients) foods.add(foodKey(name));
    }
  }

  return Array.from({ length: DAYS_PER_WEEK }, (_, dayIndex) =>
    MEAL_TYPES.map((mealType) => {
      const meals = chosen[mealType];
      if (meals.length === 0) return { dayIndex, mealType, recipeId: null, servingsMultiplier: 1 };
      const recipe = meals[dayIndex % meals.length];
      return { dayIndex, mealType, recipeId: recipe.id, servingsMultiplier: householdSize / recipe.baseServings };
    })
  ).flat();
}

/** Picks another meal for one slot: one that isn't in the week yet if there is any, and never the current one if it can. */
export function generateSingleMeal({
  diets = [],
  favoriteRecipeIds = [],
  householdSize = 2,
  mealType,
  excludeRecipeId,
  plannedRecipeIds = [],
  customRecipes = [],
  ratings = new Map(),
  template = null,
  atHome = [],
}) {
  const all = findRecipesWithExtra({ mealType, diets }, customRecipes);
  if (all.length === 0) return { recipeId: null, servingsMultiplier: 1 };
  const others = all.filter((r) => r.id !== excludeRecipeId);
  const fresh = others.filter((r) => !plannedRecipeIds.includes(r.id));
  const pool = [fresh, others, all].find((list) => list.length > 0);

  const planned = plannedRecipeIds.map((id) => getRecipeByIdWithExtra(id, customRecipes)).filter(Boolean);
  const foods = new Set([...atHome, ...planned.flatMap((r) => r.ingredients.map((i) => foodKey(i.name)))]);
  const taste = { favoriteIds: new Set(favoriteRecipeIds), ratings, template, foods, newFood: NEW_FOOD_IN_SWAP };
  const recipe = weightedPick(pool, taste);
  return { recipeId: recipe.id, servingsMultiplier: householdSize / recipe.baseServings };
}
