import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getShoppingList } from '../services/shoppingList.js';
import { getCurrentPlan } from '../services/planAccess.js';
import { createInstacartShoppingListLink } from '../services/instacartService.js';

const router = express.Router();

router.post('/send', requireAuth, async (req, res) => {
  const current = getCurrentPlan(req.kitchen.id);
  const { items, extras } = getShoppingList(req.kitchen.id);
  const groceryList = [...items, ...extras.map((e) => ({ name: e.name, quantity: 1, unit: 'each' }))];

  if (groceryList.length === 0) {
    return res.status(400).json({ error: 'Your grocery list is empty.' });
  }

  try {
    const url = await createInstacartShoppingListLink({
      title: current ? `Groceries for the week of ${current.plan.week_start_date}` : 'Groceries',
      lineItems: groceryList,
    });
    res.json({ url });
  } catch (err) {
    if (err.code === 'NOT_CONFIGURED') {
      return res.status(503).json({ error: "Instacart isn't connected to this site yet. Copy your list instead." });
    }
    console.error(err);
    res.status(502).json({ error: "Instacart didn't accept the list. Try again in a few minutes." });
  }
});

export default router;
