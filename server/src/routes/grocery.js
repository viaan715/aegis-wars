import express from 'express';
import db from '#db';
import { requireAuth } from '../middleware/auth.js';
import { estimateGroceryListCost } from '../services/costEstimate.js';
import { getShoppingList, serializeGroceryItem } from '../services/shoppingList.js';
import { addExtra } from '../services/stock.js';
import { getPublicKey, isPushAddress, saveDevice } from '../services/push.js';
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

const isTime = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const toIso = (time) => (time == null ? null : new Date(time).toISOString());

/** The browser works out emailAt and remindAt, because only it knows the person's time zone. */
router.put('/trip', requireAuth, (req, res) => {
  const { shopOn, emailAt, remindAt } = req.body;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(shopOn) || Number.isNaN(Date.parse(shopOn))) {
    return res.status(400).json({ error: 'Pick a shopping date.' });
  }
  if ([emailAt, remindAt].some((v) => v != null && !isTime(v))) {
    return res.status(400).json({ error: 'emailAt and remindAt must be dates and times' });
  }
  db.prepare('INSERT OR REPLACE INTO shopping_trips (user_id, shop_on, email_at, remind_at) VALUES (?, ?, ?, ?)').run(
    req.kitchen.id,
    shopOn,
    toIso(emailAt),
    toIso(remindAt)
  );
  res.json({ trip: getTrip(req.kitchen.id) });
});

router.delete('/trip', requireAuth, (req, res) => {
  db.prepare('DELETE FROM shopping_trips WHERE user_id = ?').run(req.kitchen.id);
  res.status(204).end();
});

router.get('/reminders', requireAuth, async (_req, res, next) => {
  try {
    res.json({ key: await getPublicKey() });
  } catch (err) {
    next(err);
  }
});

/** Signs this device up. remindAt is for a trip that was planned before trips had reminders. */
router.put('/reminders', requireAuth, (req, res) => {
  const { endpoint, remindAt } = req.body;
  if (typeof endpoint !== 'string' || !isPushAddress(endpoint) || (remindAt != null && !isTime(remindAt))) {
    return res.status(400).json({ error: "Reminders don't work in this browser." });
  }
  saveDevice(req.user.id, endpoint);
  if (remindAt) {
    db.prepare('UPDATE shopping_trips SET remind_at = ? WHERE user_id = ? AND remind_at IS NULL AND remind_tries = 0').run(toIso(remindAt), req.kitchen.id);
  }
  res.status(204).end();
});

export default router;
