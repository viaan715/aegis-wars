import express from 'express';
import db from '#db';
import { requireAuth } from '../middleware/auth.js';
import { getMealIdeas } from '../services/mealIdeas.js';
import { LOCATIONS, addExtra, getLastPurchases, saveStock } from '../services/stock.js';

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

router.post('/', requireAuth, (req, res) => {
  const { ingredientName, quantity, unit, location } = req.body;
  const isText = (v) => typeof v === 'string' && v.trim();
  if (!isText(ingredientName) || !isText(unit) || !Number.isFinite(quantity) || quantity < 0) {
    return res.status(400).json({ error: 'Add a name, an amount and a unit.' });
  }
  if (location != null && !LOCATIONS.includes(location)) {
    return res.status(400).json({ error: `location must be one of: ${LOCATIONS.join(', ')}` });
  }
  const row = saveStock(req.kitchen.id, { name: ingredientName, quantity, unit, location });
  res.status(201).json({ pantryItem: serialize(row) });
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

/** Finished it: take it out of the kitchen and put it on the next shopping list. */
router.post('/:id/used-up', requireAuth, (req, res) => {
  const row = findOwn(req);
  if (!row) return res.status(404).json({ error: 'Pantry item not found' });
  db.transaction(() => {
    db.prepare('DELETE FROM pantry_items WHERE id = ?').run(row.id);
    addExtra(req.kitchen.id, row.ingredient_name);
  })();
  res.status(204).end();
});

router.delete('/:id', requireAuth, (req, res) => {
  const row = findOwn(req);
  if (!row) return res.status(404).json({ error: 'Pantry item not found' });
  db.prepare('DELETE FROM pantry_items WHERE id = ?').run(row.id);
  res.status(204).end();
});

export default router;
