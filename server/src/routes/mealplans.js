import express from 'express';
import db from '#db';
import { requireAuth } from '../middleware/auth.js';
import { DAYS_PER_WEEK, generatePlan, generateSingleMeal, MEAL_TYPES, TEMPLATES } from '../services/mealPlanGenerator.js';
import { summarizeNutrition } from '../services/groceryListBuilder.js';
import { getCurrentPlan, getPlanById, getPlanHistory, serializeItems } from '../services/planAccess.js';
import { createCustomRecipe, getCustomRecipesForUser, validateCustomRecipeInput } from '../services/customRecipes.js';
import { getRatingsMapForUser } from '../services/ratings.js';
import { getFoodAtHome } from '../services/stock.js';

const router = express.Router();

function getFavoriteIds(userId) {
  return db
    .prepare('SELECT recipe_id FROM favorites WHERE user_id = ?')
    .all(userId)
    .map((r) => r.recipe_id);
}

/** `today` is the person's own date (YYYY-MM-DD); without it, the server's. */
function upcomingMonday(today) {
  const given = new Date(`${today}T12:00:00`);
  const now = Number.isNaN(given.getTime()) ? new Date() : given;
  const day = now.getDay(); // 0 = Sunday, 1 = Monday, ...
  const daysUntilMonday = day === 1 ? 0 : ((8 - day) % 7);
  const monday = new Date(now);
  monday.setDate(now.getDate() + daysUntilMonday);
  return monday.toLocaleDateString('en-CA'); // YYYY-MM-DD, local: toISOString() gives tomorrow on US evenings
}

function toGeneratorItems(items) {
  return items.map((i) => ({ dayIndex: i.day_index, recipeId: i.recipe_id, servingsMultiplier: i.servings_multiplier }));
}

function planSummary(plan) {
  return { id: plan.id, weekStartDate: plan.week_start_date, householdSize: plan.household_size };
}

/** Saves a week for a kitchen, and gives the reply that shows it. A meal without a recipeId is an empty one. */
function savePlan(kitchen, today, items) {
  const insertItem = db.prepare(
    'INSERT INTO meal_plan_items (meal_plan_id, day_index, meal_type, recipe_id, servings_multiplier) VALUES (?, ?, ?, ?, ?)'
  );
  db.transaction(() => {
    const result = db
      .prepare('INSERT INTO meal_plans (user_id, week_start_date, household_size) VALUES (?, ?, ?)')
      .run(kitchen.id, upcomingMonday(today), kitchen.household_size);
    for (const item of items) {
      insertItem.run(result.lastInsertRowid, item.dayIndex, item.mealType, item.recipeId ?? '', item.servingsMultiplier); // '' = empty slot; the column is NOT NULL
    }
  })();

  const customRecipes = getCustomRecipesForUser(kitchen.id);
  const { plan, items: dbItems } = getCurrentPlan(kitchen.id);
  return {
    mealPlan: planSummary(plan),
    items: serializeItems(dbItems, customRecipes),
    nutrition: summarizeNutrition(toGeneratorItems(dbItems), customRecipes),
  };
}

const nameKey = (name) => String(name ?? '').trim().toLowerCase();

/** Saves a week the person chose: `meals` names a dish for each slot, and `recipes` has those the kitchen has no recipe for yet. */
router.post('/', requireAuth, (req, res) => {
  const { meals, recipes, today } = req.body || {};
  if (!Array.isArray(meals) || !Array.isArray(recipes)) return res.status(400).json({ error: 'meals and recipes must be lists' });

  let added;
  try {
    added = recipes.map((recipe) => validateCustomRecipeInput(recipe ?? {}));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  const recipeFor = new Map(getCustomRecipesForUser(req.kitchen.id).map((r) => [nameKey(r.name), r]));
  const fresh = new Map(added.map((r) => [nameKey(r.name), r]).filter(([name]) => !recipeFor.has(name)));

  const dishes = meals.filter((m) => nameKey(m?.dish));
  if (dishes.length === 0) return res.status(400).json({ error: 'Pick at least one meal.' });
  const missing = dishes.find((m) => !recipeFor.has(nameKey(m.dish)) && !fresh.has(nameKey(m.dish)));
  if (missing) return res.status(400).json({ error: `There is no recipe for "${missing.dish}" yet.` });

  for (const [name, recipe] of fresh) recipeFor.set(name, createCustomRecipe(req.kitchen.id, recipe));
  const items = Array.from({ length: DAYS_PER_WEEK }, (_, dayIndex) =>
    MEAL_TYPES.map((mealType) => {
      const recipe = recipeFor.get(nameKey(dishes.find((m) => m.dayIndex === dayIndex && m.mealType === mealType)?.dish));
      return { dayIndex, mealType, recipeId: recipe?.id, servingsMultiplier: recipe ? req.kitchen.household_size / recipe.baseServings : 1 };
    })
  ).flat();
  res.status(201).json(savePlan(req.kitchen, today, items));
});

router.post('/generate', requireAuth, (req, res) => {
  const { template, today } = req.body || {};
  if (template && !TEMPLATES.includes(template)) {
    return res.status(400).json({ error: `template must be one of: ${TEMPLATES.join(', ')}` });
  }

  const diets = JSON.parse(req.kitchen.diet_restrictions);
  const householdSize = req.kitchen.household_size;
  const favoriteRecipeIds = getFavoriteIds(req.user.id);
  const customRecipes = getCustomRecipesForUser(req.kitchen.id);
  const ratings = getRatingsMapForUser(req.user.id);

  const atHome = getFoodAtHome(req.kitchen.id).keys();

  const items = generatePlan({ diets, favoriteRecipeIds, householdSize, customRecipes, ratings, template, atHome });
  res.status(201).json(savePlan(req.kitchen, today, items));
});

router.get('/current', requireAuth, (req, res) => {
  const current = getCurrentPlan(req.kitchen.id);
  if (!current) return res.json({ mealPlan: null, items: [], nutrition: null });

  const customRecipes = getCustomRecipesForUser(req.kitchen.id);
  const { plan, items } = current;
  res.json({
    mealPlan: planSummary(plan),
    items: serializeItems(items, customRecipes),
    nutrition: summarizeNutrition(toGeneratorItems(items), customRecipes),
  });
});

router.get('/history', requireAuth, (req, res) => {
  const history = getPlanHistory(req.kitchen.id).map((plan) => ({
    id: plan.id,
    weekStartDate: plan.week_start_date,
    householdSize: plan.household_size,
    createdAt: plan.created_at,
  }));
  res.json({ history });
});

router.get('/:id', requireAuth, (req, res) => {
  const planId = Number(req.params.id);
  if (!Number.isInteger(planId)) return res.status(400).json({ error: 'Invalid plan id' });

  const found = getPlanById(req.kitchen.id, planId);
  if (!found) return res.status(404).json({ error: 'Meal plan not found' });

  const customRecipes = getCustomRecipesForUser(req.kitchen.id);
  const { plan, items } = found;
  res.json({
    mealPlan: planSummary(plan),
    items: serializeItems(items, customRecipes),
    nutrition: summarizeNutrition(toGeneratorItems(items), customRecipes),
  });
});

router.patch('/current/items/:dayIndex/:mealType', requireAuth, (req, res) => {
  const dayIndex = Number(req.params.dayIndex);
  const { mealType } = req.params;
  if (!MEAL_TYPES.includes(mealType) || !Number.isInteger(dayIndex) || dayIndex < 0 || dayIndex > 6) {
    return res.status(400).json({ error: 'Invalid dayIndex or mealType' });
  }

  const current = getCurrentPlan(req.kitchen.id);
  if (!current) return res.status(404).json({ error: 'No meal plan exists yet' });

  const existing = current.items.find((i) => i.day_index === dayIndex && i.meal_type === mealType);
  if (!existing) return res.status(404).json({ error: 'Meal slot not found' });

  const diets = JSON.parse(req.kitchen.diet_restrictions);
  const favoriteRecipeIds = getFavoriteIds(req.user.id);
  const customRecipes = getCustomRecipesForUser(req.kitchen.id);
  const ratings = getRatingsMapForUser(req.user.id);
  const replacement = generateSingleMeal({
    diets,
    favoriteRecipeIds,
    householdSize: req.kitchen.household_size,
    mealType,
    excludeRecipeId: existing.recipe_id,
    plannedRecipeIds: current.items.filter((i) => i !== existing).map((i) => i.recipe_id),
    customRecipes,
    ratings,
    atHome: getFoodAtHome(req.kitchen.id).keys(),
  });

  db.prepare('UPDATE meal_plan_items SET recipe_id = ?, servings_multiplier = ? WHERE id = ?').run(
    replacement.recipeId ?? '',
    replacement.servingsMultiplier,
    existing.id
  );

  const updated = getCurrentPlan(req.kitchen.id);
  res.json({
    items: serializeItems(updated.items, customRecipes),
    nutrition: summarizeNutrition(toGeneratorItems(updated.items), customRecipes),
  });
});

router.patch('/current/items/swap-positions', requireAuth, (req, res) => {
  const { mealType, dayIndexA, dayIndexB } = req.body || {};
  if (
    !MEAL_TYPES.includes(mealType) ||
    !Number.isInteger(dayIndexA) ||
    !Number.isInteger(dayIndexB) ||
    dayIndexA < 0 ||
    dayIndexA > 6 ||
    dayIndexB < 0 ||
    dayIndexB > 6 ||
    dayIndexA === dayIndexB
  ) {
    return res.status(400).json({ error: 'mealType and two distinct dayIndex values (0-6) are required' });
  }

  const current = getCurrentPlan(req.kitchen.id);
  if (!current) return res.status(404).json({ error: 'No meal plan exists yet' });

  const itemA = current.items.find((i) => i.day_index === dayIndexA && i.meal_type === mealType);
  const itemB = current.items.find((i) => i.day_index === dayIndexB && i.meal_type === mealType);
  if (!itemA || !itemB) return res.status(404).json({ error: 'Meal slot not found' });

  db.transaction(() => {
    db.prepare('UPDATE meal_plan_items SET recipe_id = ?, servings_multiplier = ? WHERE id = ?').run(
      itemB.recipe_id,
      itemB.servings_multiplier,
      itemA.id
    );
    db.prepare('UPDATE meal_plan_items SET recipe_id = ?, servings_multiplier = ? WHERE id = ?').run(
      itemA.recipe_id,
      itemA.servings_multiplier,
      itemB.id
    );
  })();

  const customRecipes = getCustomRecipesForUser(req.kitchen.id);
  const updated = getCurrentPlan(req.kitchen.id);
  res.json({
    items: serializeItems(updated.items, customRecipes),
    nutrition: summarizeNutrition(toGeneratorItems(updated.items), customRecipes),
  });
});

export default router;
