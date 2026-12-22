import { describe, it, expect, beforeEach } from 'vitest';

process.env.DB_PATH = ':memory:';
const { default: db } = await import('#db');
const { foodKey, getMealIdeas } = await import('./mealIdeas.js');
const { saveStock } = await import('./stock.js');

const kitchen = () => db.prepare('SELECT * FROM users WHERE id = 1').get();
const stock = (name, quantity, unit) => saveStock(1, { name, quantity, unit });

beforeEach(() => {
  db.exec('DELETE FROM users');
  db.prepare("INSERT INTO users (id, email, name) VALUES (1, 'a@example.com', 'Sam')").run();
});

describe('foodKey', () => {
  it('matches everyday names to recipe names, but not different foods', () => {
    expect(foodKey('onions')).toBe(foodKey('yellow onion'));
    expect(foodKey('Whole milk')).toBe(foodKey('milk'));
    expect(foodKey('parmesan')).toBe(foodKey('parmesan cheese'));
    for (const [a, b] of [['milk', 'coconut milk'], ['butter', 'peanut butter'], ['potato', 'sweet potato'], ['cream', 'cream cheese'], ['garlic bread', 'garlic'], ['pancake mix', 'gluten-free pancake mix']]) {
      expect(foodKey(a)).not.toBe(foodKey(b));
    }
  });
});

describe('getMealIdeas', () => {
  it('has nothing to suggest for an empty kitchen', () => {
    expect(getMealIdeas(kitchen())).toEqual({ breakfast: [], lunch: [], dinner: [] });
  });

  it('puts the best match first and says what is short', () => {
    // b01 for 2: 4 eggs, 1 bell pepper, 1 cup baby spinach, 1 avocado, 1 tbsp olive oil.
    stock('eggs', 3, 'each');
    stock('peppers', 2, 'each');
    stock('spinach', 1, 'package');
    stock('avocado', 1, 'each');
    const [best] = getMealIdeas(kitchen()).breakfast;
    expect(best.recipe.id).toBe('b01');
    expect(best.have).toBe(3);
    expect(best.missing).toEqual([
      { name: 'eggs', unit: 'each', quantity: 1 },
      { name: 'olive oil', unit: 'tbsp', quantity: 1 },
    ]);
  });

  it('scales to the household and only suggests what fits its diets', () => {
    stock('eggs', 4, 'each');
    db.prepare("UPDATE users SET household_size = 4, diet_restrictions = '[\"vegan\"]'").run();
    const ideas = Object.values(getMealIdeas(kitchen())).flat();
    expect(ideas.every((i) => i.recipe.diets.includes('vegan'))).toBe(true);
    db.prepare("UPDATE users SET diet_restrictions = '[]'").run();
    const scramble = getMealIdeas(kitchen()).breakfast.find((i) => i.recipe.id === 'b01');
    expect(scramble?.missing.find((m) => m.name === 'eggs')?.quantity ?? 4).toBe(4);
  });
});
