import express from 'express';
import db from '#db';
import { requireAuth } from '../middleware/auth.js';
import { getMealIdeas } from '../services/mealIdeas.js';
import { LOCATIONS, getLastPurchases, saveStock, useUp } from '../services/stock.js';

const router = express.Router();

function serialize(row, lastPurchases = new Map()) {
  return {
    id: row.id,
    ingredientName: row.ingredient_name,
    quantity: row.quantity,
    unit: row.unit,
    location: row.location,
    lastPurchase: lastPurchases.get(row.ingredient_name.toLowerCase()) ?? null,
  };
}

function findOwn(req) {
  return db.prepare('SELECT * FROM pantry_items WHERE id = ? AND user_id = ?').get(req.params.id, req.kitchen.id);
}

router.get('/', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM pantry_items WHERE user_id = ? ORDER BY ingredient_name')
    .all(req.kitchen.id);
  const lastPurchases = getLastPurchases(req.kitchen.id);
  res.json({ pantryItems: rows.map((r) => serialize(r, lastPurchases)), mealIdeas: getMealIdeas(req.kitchen) });
});

const isText = (v) => typeof v === 'string' && v.trim();

function problemWith(item) {
  if (!isText(item?.ingredientName) || !isText(item.unit) || !Number.isFinite(item.quantity) || item.quantity < 0) {
    return 'Add a name, an amount and a unit.';
  }
  if (item.location != null && !LOCATIONS.includes(item.location)) return `location must be one of: ${LOCATIONS.join(', ')}`;
  return null;
}

const save = (kitchenId, { ingredientName: name, quantity, unit, location }) => saveStock(kitchenId, { name, quantity, unit, location });

router.post('/', requireAuth, (req, res) => {
  const problem = problemWith(req.body);
  if (problem) return res.status(400).json({ error: problem });
  res.status(201).json({ pantryItem: serialize(save(req.kitchen.id, req.body)) });
});

/** Sets many amounts at once and marks others as used up, or changes nothing if one of them isn't right. */
router.put('/', requireAuth, (req, res) => {
  const { items, usedUp } = req.body;
  if (!Array.isArray(items) || !Array.isArray(usedUp) || !usedUp.every(Number.isInteger)) {
    return res.status(400).json({ error: 'items and usedUp are required' });
  }
  const problem = items.map(problemWith).find(Boolean);
  if (problem) return res.status(400).json({ error: problem });
  db.transaction(() => {
    for (const id of usedUp) useUp(req.kitchen.id, id); // Someone else in the kitchen may have been faster, and that's fine.
    for (const item of items) save(req.kitchen.id, item);
  })();
  res.status(204).end();
});

router.patch('/:id', requireAuth, (req, res) => {
  const row = findOwn(req);
  if (!row) return res.status(404).json({ error: 'Pantry item not found' });
  const { quantity = row.quantity, location = row.location } = req.body;
  if (!Number.isFinite(quantity) || quantity < 0) return res.status(400).json({ error: 'The amount needs to be 0 or more.' });
  if (!LOCATIONS.includes(location)) {
    return res.status(400).json({ error: `location must be one of: ${LOCATIONS.join(', ')}` });
  }
  db.prepare('UPDATE pantry_items SET quantity = ?, location = ? WHERE id = ?').run(quantity, location, row.id);
  res.json({ pantryItem: serialize({ ...row, quantity, location }) });
});

router.post('/:id/used-up', requireAuth, (req, res) => {
  const found = db.transaction(() => useUp(req.kitchen.id, Number(req.params.id)))();
  if (!found) return res.status(404).json({ error: 'Pantry item not found' });
  res.status(204).end();
});

router.delete('/:id', requireAuth, (req, res) => {
  const row = findOwn(req);
  if (!row) return res.status(404).json({ error: 'Pantry item not found' });
  db.prepare('DELETE FROM pantry_items WHERE id = ?').run(row.id);
  res.status(204).end();
});

export default router;
