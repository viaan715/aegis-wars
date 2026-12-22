import db from '#db';
import { buildGroceryList, key } from './groceryListBuilder.js';
import { getCurrentPlan } from './planAccess.js';
import { getCustomRecipesForUser } from './customRecipes.js';
import { getLastPurchases } from './stock.js';

/** Recomputes the grocery list for the user's current plan and syncs it into
 * grocery_list_items, preserving each item's checked state where the item
 * (by name+unit) still appears in the recomputed list. */
function syncGroceryList(planId, userId) {
  const items = db.prepare('SELECT * FROM meal_plan_items WHERE meal_plan_id = ?').all(planId);
  const pantry = db.prepare('SELECT * FROM pantry_items WHERE user_id = ?').all(userId);
  const customRecipes = getCustomRecipesForUser(userId);

  const computed = buildGroceryList(
    items.map((i) => ({ recipeId: i.recipe_id, servingsMultiplier: i.servings_multiplier })),
    pantry,
    customRecipes
  );

  const existingRows = db.prepare('SELECT * FROM grocery_list_items WHERE meal_plan_id = ?').all(planId);
  const existingByKey = new Map(existingRows.map((r) => [key(r.ingredient_name, r.unit), r]));
  const computedKeys = new Set(computed.map((c) => key(c.name, c.unit)));

  const insert = db.prepare(
    'INSERT INTO grocery_list_items (meal_plan_id, ingredient_name, quantity, unit, category, checked) VALUES (?, ?, ?, ?, ?, 0)'
  );
  const update = db.prepare(
    'UPDATE grocery_list_items SET quantity = ?, category = ? WHERE id = ?'
  );
  const remove = db.prepare('DELETE FROM grocery_list_items WHERE id = ?');

  db.transaction(() => {
    for (const c of computed) {
      const existing = existingByKey.get(key(c.name, c.unit));
      if (existing) {
        if (existing.quantity !== c.quantity || existing.category !== c.category) update.run(c.quantity, c.category, existing.id);
      } else {
        insert.run(planId, c.name, c.quantity, c.unit, c.category);
      }
    }
    for (const row of existingRows) {
      if (!computedKeys.has(key(row.ingredient_name, row.unit))) {
        remove.run(row.id);
      }
    }
  })();

  return db
    .prepare('SELECT * FROM grocery_list_items WHERE meal_plan_id = ? ORDER BY category, ingredient_name')
    .all(planId);
}

export function serializeGroceryItem(row) {
  return {
    id: row.id,
    name: row.ingredient_name,
    quantity: row.quantity,
    unit: row.unit,
    category: row.category,
    checked: Boolean(row.checked),
  };
}

/** Everything to buy next time: what the plan still needs, plus the extras it doesn't cover. */
export function getShoppingList(userId) {
  const current = getCurrentPlan(userId);
  const lastPurchases = getLastPurchases(userId);
  const stock = db.prepare('SELECT * FROM pantry_items WHERE user_id = ? AND quantity > 0').all(userId);

  const items = (current ? syncGroceryList(current.plan.id, userId) : []).map((row) => {
    const name = row.ingredient_name.toLowerCase();
    // Same thing in a unit we can't subtract (a package vs. 2 cups): say so and let the person decide.
    const atHome = stock.filter(
      (s) => s.ingredient_name.toLowerCase() === name && s.unit.toLowerCase() !== row.unit.toLowerCase()
    );
    return {
      ...serializeGroceryItem(row),
      atHome: atHome.map((s) => ({ quantity: s.quantity, unit: s.unit, location: s.location })),
      lastPurchase: lastPurchases.get(name) ?? null,
    };
  });

  const planned = new Set(items.map((i) => i.name.toLowerCase()));
  const extras = db
    .prepare('SELECT id, name, checked FROM shopping_extras WHERE user_id = ? ORDER BY id')
    .all(userId)
    .filter((e) => !planned.has(e.name))
    .map((e) => ({ ...e, checked: Boolean(e.checked), lastPurchase: lastPurchases.get(e.name) ?? null }));

  return { hasPlan: Boolean(current), items, extras };
}
