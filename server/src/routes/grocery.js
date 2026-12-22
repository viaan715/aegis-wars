import express from 'express';
import db from '#db';
import { requireAuth } from '../middleware/auth.js';
import { estimateGroceryListCost } from '../services/costEstimate.js';
import { getShoppingList, serializeGroceryItem } from '../services/shoppingList.js';
import { addExtra } from '../services/stock.js';
import { isEmailConfigured } from '../services/emailService.js';

const router = express.Router();

router.get('/current', requireAuth, (req, res) => {
  const list = getShoppingList(req.kitchen.id);
  res.json({
    ...list,
    estimatedCost: estimateGroceryListCost(list.items),
    trip: getTrip(req.kitchen.id),
    instacartAvailable: Boolean(process.env.INSTACART_API_KEY),
  });
});

router.patch('/items/:id', requireAuth, (req, res) => {
  const { checked } = req.body;
  if (typeof checked !== 'boolean') return res.status(400).json({ error: 'checked (boolean) is required' });

  const row = db
    .prepare(
      `SELECT gli.* FROM grocery_list_items gli
       JOIN meal_plans mp ON mp.id = gli.meal_plan_id
       WHERE gli.id = ? AND mp.user_id = ?`
    )
    .get(req.params.id, req.kitchen.id);
  if (!row) return res.status(404).json({ error: 'Grocery item not found' });

  db.prepare('UPDATE grocery_list_items SET checked = ? WHERE id = ?').run(checked ? 1 : 0, row.id);
  res.json({ item: serializeGroceryItem({ ...row, checked: checked ? 1 : 0 }) });
});

router.post('/extras', requireAuth, (req, res) => {
  const { name } = req.body;
  if (typeof name !== 'string' || !name.trim() || name.length > 100) {
    return res.status(400).json({ error: 'Type what you want to buy.' });
  }
  addExtra(req.kitchen.id, name);
  res.status(201).json(getShoppingList(req.kitchen.id));
});

router.patch('/extras/:id', requireAuth, (req, res) => {
  const { checked } = req.body;
  if (typeof checked !== 'boolean') return res.status(400).json({ error: 'checked (boolean) is required' });
  const result = db
    .prepare('UPDATE shopping_extras SET checked = ? WHERE id = ? AND user_id = ?')
    .run(checked ? 1 : 0, req.params.id, req.kitchen.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Grocery item not found' });
  res.status(204).end();
});

router.delete('/extras/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM shopping_extras WHERE id = ? AND user_id = ?').run(req.params.id, req.kitchen.id);
  res.status(204).end();
});

function getTrip(userId) {
  const trip = db.prepare('SELECT * FROM shopping_trips WHERE user_id = ?').get(userId);
  return {
    shopOn: trip?.shop_on ?? null,
    wantsEmail: Boolean(trip?.email_at),
    emailed: Boolean(trip?.emailed),
    emailAvailable: isEmailConfigured(),
  };
}

/** The browser works out emailAt, because only it knows the person's time zone. */
router.put('/trip', requireAuth, (req, res) => {
  const { shopOn, emailAt } = req.body;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(shopOn) || Number.isNaN(Date.parse(shopOn))) {
    return res.status(400).json({ error: 'Pick a shopping date.' });
  }
  if (emailAt != null && Number.isNaN(Date.parse(emailAt))) {
    return res.status(400).json({ error: 'emailAt must be a date and time' });
  }
  db.prepare('INSERT OR REPLACE INTO shopping_trips (user_id, shop_on, email_at) VALUES (?, ?, ?)').run(
    req.kitchen.id,
    shopOn,
    emailAt ? new Date(emailAt).toISOString() : null
  );
  res.json({ trip: getTrip(req.kitchen.id) });
});

router.delete('/trip', requireAuth, (req, res) => {
  db.prepare('DELETE FROM shopping_trips WHERE user_id = ?').run(req.kitchen.id);
  res.status(204).end();
});

export default router;
