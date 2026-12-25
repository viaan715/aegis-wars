import { getRecipeByIdWithExtra } from '../data/recipeStore.js';
import { convert, covers, toShop } from './foods.js';

/** Whether two { name, unit } belong on one line of the list. */
export function isSameRow(a, b) {
  return a.name.trim().toLowerCase() === b.name.trim().toLowerCase() && convert(1, a.unit, b.unit) !== null;
}

/** Adds up what the planned meals need, minus what is at home, written the way you'd shop for it. */
export function buildGroceryList(mealPlanItems, pantryItems = [], customRecipes = []) {
  const needed = [];

  for (const item of mealPlanItems) {
    if (!item.recipeId) continue;
    const recipe = getRecipeByIdWithExtra(item.recipeId, customRecipes);
    if (!recipe) continue;

    for (const { name, quantity, unit, category } of recipe.ingredients) {
      const sum = needed.find((n) => isSameRow(n, { name, unit }));
      const amount = quantity * item.servingsMultiplier;
      if (sum) sum.quantity += convert(amount, unit, sum.unit);
      else needed.push({ name, unit, category, quantity: amount });
    }
  }

  const atHome = pantryItems.map((p) => ({ ...p })); // what's taken for one food can't be used for another
  for (const food of needed) {
    for (const stock of atHome.filter((s) => covers(s.ingredient_name, food.name))) {
      const have = convert(stock.quantity, stock.unit, food.unit);
      if (!have) continue; // a unit we can't compare, or nothing left
      const used = Math.min(have, food.quantity);
      food.quantity -= used;
      stock.quantity *= 1 - used / have;
    }
  }

  return needed
    .filter((n) => n.quantity > 0.01)
    .map((n) => ({ ...n, ...toShop(n.quantity, n.unit) }))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}

/**
 * Per-person nutrition totals. Recipe nutrition values are already
 * per-serving, and each person eats one serving of each planned meal
 * regardless of household size, so no servings-multiplier scaling applies
 * here (that multiplier only scales the grocery list quantities).
 */
export function summarizeNutrition(mealPlanItems, customRecipes = []) {
  const perDay = Array.from({ length: 7 }, (_, dayIndex) => ({
    dayIndex,
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  }));
  const week = { calories: 0, protein: 0, carbs: 0, fat: 0 };

  for (const item of mealPlanItems) {
    if (!item.recipeId) continue;
    const recipe = getRecipeByIdWithExtra(item.recipeId, customRecipes);
    if (!recipe) continue;

    const day = perDay[item.dayIndex];
    day.calories += recipe.nutrition.calories;
    day.protein += recipe.nutrition.protein;
    day.carbs += recipe.nutrition.carbs;
    day.fat += recipe.nutrition.fat;
  }

  for (const day of perDay) {
    day.calories = Math.round(day.calories);
    day.protein = Math.round(day.protein);
    day.carbs = Math.round(day.carbs);
    day.fat = Math.round(day.fat);
    week.calories += day.calories;
    week.protein += day.protein;
    week.carbs += day.carbs;
    week.fat += day.fat;
  }

  return { perDay, week };
}
