// client/src/utils/gemini.js is tested here because only the server has a test runner.
import { describe, expect, it } from 'vitest';
import { toChanges } from '../../../client/src/utils/gemini.js';
import { toDraft } from '../../../client/src/utils/receiptDraft.js';

const stock = [
  { id: 1, ingredientName: 'eggs', quantity: 3, unit: 'each', location: 'fridge' },
  { id: 2, ingredientName: 'milk', quantity: 1, unit: 'gallon', location: 'fridge' },
  { id: 3, ingredientName: 'rice', quantity: 2, unit: 'cup', location: 'pantry' },
];

describe("Gemini's changes", () => {
  it('from a photo: new amounts, and what is kept there but not in the photo, which stays unless ticked', () => {
    const reply = { places: ['fridge'], items: [{ name: 'Eggs', quantity: 9, unit: 'each', location: 'fridge' }] };
    const { items, missing } = toChanges(reply, stock);
    expect(items).toMatchObject([{ name: 'eggs', quantity: 9, before: { quantity: 3 } }]);
    expect(missing).toMatchObject([{ id: 2, usedUp: false }]);
  });

  it('from a message: finished food is ticked, in whatever unit, and the rest is left alone', () => {
    const { items, missing } = toChanges({ places: [], items: [{ name: 'milk', quantity: 0, unit: 'each', location: 'fridge' }] }, stock);
    expect(items).toEqual([]);
    expect(missing).toMatchObject([{ id: 2, usedUp: true }]);
  });

  it('survives a reply in the wrong form', () => {
    expect(toChanges(null, stock)).toEqual({ items: [], missing: [] });
    const { items } = toChanges({ items: [null, { name: 7 }, { name: 'peas', quantity: 'some', location: 'shed' }] }, stock);
    expect(items).toMatchObject([{ name: 'peas', quantity: 1, unit: 'each', location: 'fridge' }]);
  });
});

it("only takes a receipt's values in the right form", () => {
  const draft = toDraft({
    store: ' Corner Market ',
    purchasedOn: 'yesterday',
    total: '9',
    items: [{ name: 'Milk', printedAs: 'MLK 1GAL', quantity: 1, unit: 'gallon', price: 3.2, location: 'fridge' }, { name: 'soap', price: null, location: 'none' }, { name: '' }, null],
  });
  expect(draft).toEqual({
    store: 'Corner Market',
    purchasedOn: null,
    total: null,
    items: [
      { name: 'milk', printedAs: 'MLK 1GAL', quantity: 1, unit: 'gallon', price: 3.2, location: 'fridge' },
      { name: 'soap', printedAs: '', quantity: 1, unit: 'each', price: null, location: '' },
    ],
  });
});
