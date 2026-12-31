// Planning from a family's own menus: the checks on Gemini's replies (client/src/utils/menuPlan.js) and the route that saves the week.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import { menuPrompt, toRecipes, toWeek } from '../../../client/src/utils/menuPlan.js';

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test';
const { default: db } = await import('#db');
const { signToken } = await import('../utils/jwt.js');
const { default: mealplans } = await import('./mealplans.js');
const { getShoppingList } = await import('../services/shoppingList.js');

let server;
beforeAll(async () => {
  db.prepare("INSERT INTO users (id, email, name, household_size) VALUES (1, 'a@example.com', 'Sam', 4), (2, 'b@example.com', 'Kim', 2)").run();
  await new Promise((resolve) => {
    server = express().use(express.json()).use('/mealplans', mealplans).listen(0, resolve);
  });
});
afterAll(() => server.close());

async function save(body, userId = 1) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  const res = await fetch(`http://localhost:${server.address().port}/mealplans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${signToken(user)}` },
    body: JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json()) };
}
const reply = (name) => ({
  recipes: [{ name, ingredients: [{ name: 'Red Lentils', quantity: 1, unit: 'cup', category: 'pantry' }], steps: ['Simmer.'], calories: 300, protein: 18, carbs: 45, fat: 4, diets: ['vegan'] }],
});

describe("Gemini's replies", () => {
  it('always make a whole week, with every dish on the menu to choose from', () => {
    const week = toWeek({ meals: [{ day: 'Tuesday', meal: 'dinner', written: ['Lentil soup', ' lentil  SOUP', 'Tacos', 7], dish: 'Tacos' }, { day: 'Someday', meal: 'dinner', dish: 'x' }, null] });
    expect(week).toHaveLength(28);
    expect(week.filter((m) => m.dish)).toEqual([{ dayIndex: 1, mealType: 'dinner', dish: 'Tacos', choices: ['lentil SOUP', 'Tacos'] }]);
    expect(toWeek(null)).toHaveLength(28);
  });

  it('only give recipes that can be bought and saved', () => {
    const dishes = [{ name: 'Lentil soup', mealType: 'dinner' }, { name: 'Tacos', mealType: 'lunch' }];
    const answer = reply('lentil soup');
    answer.recipes[0].ingredients.push({ name: 'salt', quantity: 0, unit: 'tsp' }, null, { name: 'stock', quantity: 2, unit: 'jugs', category: 'soup' });
    const recipes = toRecipes(answer, dishes, 4);
    expect(recipes).toMatchObject([{ name: 'Lentil soup', mealType: 'dinner', baseServings: 4, nutrition: { calories: 300 } }]);
    expect(recipes[0].ingredients).toEqual([
      { name: 'red lentils', quantity: 1, unit: 'cup', category: 'pantry' },
      { name: 'stock', quantity: 2, unit: 'each', category: 'other' },
    ]);
    expect(toRecipes({ recipes: 'none' }, dishes, 4)).toEqual([]);
  });

  it('are asked to keep to the diets and wishes, only if there are any', () => {
    expect(menuPrompt({ message: '', diets: [], had: [] })).not.toMatch(/has to be|also asks|last week|undefined|false/);
    expect(menuPrompt({ message: 'No eggs', diets: ['vegetarian'], had: ['Tacos'] })).toMatch(/last week had these: \["Tacos"\][^]*has to be vegetarian[^]*"No eggs"/);
  });
});

describe('saving a chosen week', () => {
  const soup = toRecipes(reply('Lentil soup'), [{ name: 'Lentil soup', mealType: 'dinner' }], 2);
  const dinner = (dayIndex, dish = 'lentil soup ') => ({ dayIndex, mealType: 'dinner', dish });

  it('keeps the recipes for next time, leaves other meals empty and fills the grocery list', async () => {
    const first = await save({ meals: [dinner(0), dinner(3)], recipes: soup, today: '2026-12-30' });
    expect(first.status).toBe(201);
    expect(first.mealPlan.weekStartDate).toBe('2027-01-04');
    expect(first.items).toHaveLength(28);
    expect(first.items.filter((i) => i.recipe).map((i) => [i.dayIndex, i.recipe.name])).toEqual([[0, 'Lentil soup'], [3, 'Lentil soup']]);
    expect(getShoppingList(1).items).toMatchObject([{ name: 'red lentils', quantity: 4, unit: 'cup' }]); // 1 cup is for 2, and they are 4, twice

    expect((await save({ meals: [dinner(1)], recipes: soup })).status).toBe(201);
    expect(db.prepare('SELECT COUNT(*) AS n FROM custom_recipes').get().n).toBe(1);
  });

  it('refuses what it has no recipe for, without changing the plan', async () => {
    const plans = () => db.prepare('SELECT COUNT(*) AS n FROM meal_plans').get().n;
    const before = plans();
    expect(await save({ meals: [dinner(0, 'Tacos')], recipes: [] })).toMatchObject({ status: 400, error: 'There is no recipe for "Tacos" yet.' });
    expect((await save({ meals: [dinner(0)], recipes: [] }, 2)).status).toBe(400); // another kitchen's recipe
    expect((await save({ meals: [dinner(0)], recipes: [{ name: 'x' }] })).status).toBe(400);
    expect((await save({ meals: [{}, null], recipes: [] })).status).toBe(400);
    expect((await save({})).status).toBe(400);
    expect(plans()).toBe(before);
  });
});
