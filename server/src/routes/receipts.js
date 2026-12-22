import express from 'express';
import db from '#db';
import { requireAuth } from '../middleware/auth.js';
import { parseReceipt } from '../services/receiptParser.js';
import { LOCATIONS, saveStock } from '../services/stock.js';

const router = express.Router();
router.use(requireAuth);

const isPrice = (v) => v == null || (Number.isFinite(v) && v >= 0);
const isText = (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 200;

router.get('/', (req, res) => {
  const receipts = db
    .prepare('SELECT * FROM receipts WHERE user_id = ? ORDER BY purchased_on DESC, id DESC')
    .all(req.kitchen.id);
  const itemsFor = db.prepare('SELECT id, name, quantity, unit, price FROM receipt_items WHERE receipt_id = ?');
  res.json({
    receipts: receipts.map((r) => ({
      id: r.id,
      store: r.store,
      purchasedOn: r.purchased_on,
      total: r.total,
      items: itemsFor.all(r.id),
    })),
  });
});

router.post('/parse', (req, res) => {
  const { text } = req.body;
  if (typeof text !== 'string') return res.status(400).json({ error: 'text is required' });
  res.json(parseReceipt(text));
});

router.post('/', (req, res) => {
  const { store, purchasedOn, total, items } = req.body;
  if (!isText(store)) return res.status(400).json({ error: 'Add the store name.' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(purchasedOn)) return res.status(400).json({ error: 'Add the date on the receipt.' });
  if (!isPrice(total)) return res.status(400).json({ error: 'The total needs to be a number.' });
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'Add at least one item.' });
  for (const item of items) {
    if (!isText(item?.name) || !isText(item.unit) || !(Number.isFinite(item.quantity) && item.quantity > 0) || !isPrice(item.price)) {
      return res.status(400).json({ error: 'Every item needs a name, an amount and a unit.' });
    }
    if (item.location != null && !LOCATIONS.includes(item.location)) {
      return res.status(400).json({ error: `location must be one of: ${LOCATIONS.join(', ')}` });
    }
  }

  db.transaction(() => {
    const { lastInsertRowid } = db
      .prepare('INSERT INTO receipts (user_id, store, purchased_on, total) VALUES (?, ?, ?, ?)')
      .run(req.kitchen.id, store.trim(), purchasedOn, total ?? null);
    const insertItem = db.prepare(
      'INSERT INTO receipt_items (receipt_id, name, quantity, unit, price) VALUES (?, ?, ?, ?, ?)'
    );
    const bought = db.prepare('DELETE FROM shopping_extras WHERE user_id = ? AND name = ?');
    for (const item of items) {
      const name = item.name.trim().toLowerCase();
      insertItem.run(lastInsertRowid, name, item.quantity, item.unit.trim(), item.price ?? null);
      bought.run(req.kitchen.id, name);
      // No location means it isn't food to keep track of (soap, a bag).
      if (item.location) saveStock(req.kitchen.id, item, { add: true });
    }
  })();
  res.status(201).json({ saved: true });
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM receipts WHERE id = ? AND user_id = ?').run(req.params.id, req.kitchen.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Receipt not found' });
  res.status(204).end();
});

export default router;
