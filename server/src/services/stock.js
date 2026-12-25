import db from '#db';
import { foodKey } from './foods.js';

export const LOCATIONS = ['fridge', 'freezer', 'pantry'];
const clean = (text) => text.trim().toLowerCase();

const find = db.prepare(
  'SELECT * FROM pantry_items WHERE user_id = ? AND lower(ingredient_name) = ? AND lower(unit) = ?'
);

/** Sets how much is at home, or adds to it with `add` (used for new purchases). */
export function saveStock(userId, { name, quantity, unit, location }, { add = false } = {}) {
  const existing = find.get(userId, clean(name), clean(unit));
  if (existing) {
    db.prepare('UPDATE pantry_items SET quantity = ?, location = ? WHERE id = ?').run(
      add ? existing.quantity + quantity : quantity,
      location ?? existing.location,
      existing.id
    );
  } else {
    db.prepare(
      'INSERT INTO pantry_items (user_id, ingredient_name, quantity, unit, location) VALUES (?, ?, ?, ?, ?)'
    ).run(userId, clean(name), quantity, clean(unit), location ?? 'pantry');
  }
  return find.get(userId, clean(name), clean(unit));
}

/** What is at home, by foodKey. */
export function getFoodAtHome(userId) {
  const byFood = new Map();
  for (const item of db.prepare('SELECT * FROM pantry_items WHERE user_id = ? AND quantity > 0').all(userId)) {
    const key = foodKey(item.ingredient_name);
    byFood.set(key, [...(byFood.get(key) ?? []), item]);
  }
  return byFood;
}

export function addExtra(userId, name) {
  db.prepare(
    `INSERT INTO shopping_extras (user_id, name) VALUES (?, ?)
     ON CONFLICT(user_id, name) DO UPDATE SET checked = 0`
  ).run(userId, clean(name));
}

/** Finished it: takes it out of the kitchen and puts it on the next shopping list. */
export function useUp(userId, id) {
  const row = db.prepare('DELETE FROM pantry_items WHERE id = ? AND user_id = ? RETURNING ingredient_name').get(id, userId);
  if (row) addExtra(userId, row.ingredient_name);
  return Boolean(row);
}

/** The latest store and price for everything on this person's receipts, by lower-case name. */
export function getLastPurchases(userId) {
  const rows = db
    .prepare(
      `SELECT ri.name, ri.price, r.store, r.purchased_on FROM receipt_items ri
       JOIN receipts r ON r.id = ri.receipt_id
       WHERE r.user_id = ? ORDER BY r.purchased_on, r.id`
    )
    .all(userId);
  return new Map(
    rows.map((r) => [clean(r.name), { store: r.store, price: r.price, purchasedOn: r.purchased_on }])
  );
}
