import { describe, it, expect, vi, beforeAll } from 'vitest';

process.env.DB_PATH = ':memory:';
const { default: db } = await import('#db');
const { saveStock, addExtra, useUp } = await import('./stock.js');
const { getShoppingList } = await import('./shoppingList.js');
const { sendDueShoppingEmails, shoppingEmailHtml } = await import('./shoppingEmails.js');

beforeAll(() => {
  db.prepare("INSERT INTO users (id, email, name) VALUES (1, 'a@example.com', 'Sam')").run();
  db.prepare("INSERT INTO meal_plans (id, user_id, week_start_date, household_size) VALUES (1, 1, '2026-12-21', 2)").run();
  // b01 for 2 people: 4 eggs, 1 cup baby spinach, and more.
  db.prepare("INSERT INTO meal_plan_items (meal_plan_id, day_index, meal_type, recipe_id) VALUES (1, 0, 'breakfast', 'b01')").run();
});

describe('shopping list', () => {
  it('subtracts matching units, flags other units, and adds repeat purchases together', () => {
    saveStock(1, { name: 'Eggs', quantity: 1, unit: 'each', location: 'fridge' }, { add: true });
    saveStock(1, { name: 'eggs', quantity: 2, unit: 'each', location: 'fridge' }, { add: true });
    saveStock(1, { name: 'baby spinach', quantity: 1, unit: 'package', location: 'fridge' }, { add: true });
    const { items } = getShoppingList(1);
    expect(items.find((i) => i.name === 'eggs').quantity).toBe(1);
    expect(items.find((i) => i.name === 'baby spinach')).toMatchObject({
      quantity: 1,
      atHome: [{ quantity: 1, unit: 'package', location: 'fridge' }],
    });
  });

  it('keeps ticks when a line gets another unit, and joins the two lines an older version made', () => {
    // b02 for 2 people: 2 cups of greek yogurt, and more.
    db.prepare("INSERT INTO meal_plan_items (meal_plan_id, day_index, meal_type, recipe_id) VALUES (1, 1, 'breakfast', 'b02')").run();
    const rows = () => getShoppingList(1).items.filter((i) => i.name === 'olive oil' || i.name === 'greek yogurt');
    rows();
    db.prepare("UPDATE grocery_list_items SET checked = 1, unit = 'tsp', quantity = 3 WHERE ingredient_name = 'olive oil'").run();
    db.prepare("UPDATE grocery_list_items SET checked = 1 WHERE ingredient_name = 'greek yogurt'").run();
    db.prepare("INSERT INTO grocery_list_items (meal_plan_id, ingredient_name, quantity, unit, category) VALUES (1, 'greek yogurt', 2, 'tbsp', 'dairy')").run();
    expect(rows().map((r) => [r.name, r.unit, r.checked])).toEqual([['greek yogurt', 'cup', false], ['olive oil', 'tbsp', true]]);
    db.prepare("DELETE FROM meal_plan_items WHERE recipe_id = 'b02'").run();
  });

  it('lists extras once, skipping ones the plan already needs', () => {
    addExtra(1, 'Eggs');
    addExtra(1, 'Dish soap');
    addExtra(1, 'dish soap');
    expect(getShoppingList(1).extras.map((e) => e.name)).toEqual(['dish soap']);
  });
});

describe('used up', () => {
  it('moves food from the kitchen to the list, once, and only in the own kitchen', () => {
    const { id } = saveStock(1, { name: 'Oat milk', quantity: 1, unit: 'carton', location: 'fridge' });
    expect(useUp(2, id)).toBe(false);
    expect(useUp(1, id)).toBe(true);
    expect(useUp(1, id)).toBe(false);
    expect(getShoppingList(1).extras.map((e) => e.name)).toContain('oat milk');
  });
});

describe('shopping emails', () => {
  const at = new Date('2026-12-26T14:00:00Z');
  const schedule = () =>
    db.prepare("INSERT OR REPLACE INTO shopping_trips (user_id, shop_on, email_at) VALUES (1, '2026-12-26', ?)").run(at.toISOString());

  it('sends once, and only when due', async () => {
    schedule();
    const send = vi.fn().mockResolvedValue({});
    await sendDueShoppingEmails(new Date(at - 1000), send);
    expect(send).not.toHaveBeenCalled();
    await sendDueShoppingEmails(at, send);
    await sendDueShoppingEmails(at, send);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toMatchObject({ to: 'a@example.com' });
    expect(send.mock.calls[0][0].html).toContain('dish soap');
  });

  it('retries a failed send, then gives up', async () => {
    schedule();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const send = vi.fn().mockRejectedValue(new Error('down'));
    for (let i = 0; i < 8; i += 1) await sendDueShoppingEmails(at, send);
    expect(send).toHaveBeenCalledTimes(5);
  });

  it('escapes names in the email', () => {
    expect(shoppingEmailHtml('<b>', { items: [], extras: [{ name: '<img>', checked: false }] })).not.toMatch(/<b>|<img>/);
  });
});
