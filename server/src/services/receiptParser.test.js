import { describe, it, expect } from 'vitest';
import { parseReceipt, matchIngredient } from './receiptParser.js';

const RECEIPT = `
FRESH MARKET #204
123 Main St   555-010-2233
12/20/2026 4:15 PM
0004011 BANANAS        1.49 F
LRG EGGS 12CT          $3.99
2 AVOCADO              2.50
ALMOND MILK            3.29 T
FROZEN PIZZA           6.00
STORE COUPON           1.00-
2 @ 1.25
SUBTOTAL              17.27
TAX                    0.40
TOTAL                 17.67
VISA                  17.67
`;

describe('parseReceipt', () => {
  const receipt = parseReceipt(RECEIPT);

  it('reads the store, date and total', () => {
    expect(receipt).toMatchObject({ store: 'FRESH MARKET #204', purchasedOn: '2026-12-20', total: 17.67 });
  });

  it('keeps purchases and drops totals, payments, coupons and per-unit lines', () => {
    expect(receipt.items.map((i) => [i.name, i.quantity, i.price])).toEqual([
      ['banana', 1, 1.49],
      ['eggs', 12, 3.99],
      ['avocado', 2, 2.5],
      ['almond milk', 1, 3.29],
      ['frozen pizza', 1, 6],
    ]);
  });

  it('only uses the recipe unit for countable things and suggests where they go', () => {
    const byName = Object.fromEntries(receipt.items.map((i) => [i.name, i]));
    expect(byName.avocado).toMatchObject({ unit: 'each', location: 'fridge' });
    expect(byName['almond milk']).toMatchObject({ unit: 'package', location: 'fridge' });
    expect(byName['frozen pizza'].location).toBe('freezer');
  });

  it('keeps the size when the receipt shows one', () => {
    const { items } = parseReceipt('MILK 1 GAL 3.49\n2 OAT MILK 64 FL OZ 7.00\n2.5 LB GROUND TURKEY 9.98\nAVOCADO 2 LB 5.00\nSODA 2 L 1.50');
    expect(items.map((i) => [i.name, i.quantity, i.unit])).toEqual([
      ['milk', 1, 'gallon'],
      ['oat milk', 128, 'fl oz'],
      ['ground turkey', 2.5, 'lb'],
      ['avocado', 1, 'each'],
      ['soda 2 l', 1, 'package'],
    ]);
  });

  it('returns an empty draft for unreadable text', () => {
    expect(parseReceipt('~~ ..\n99/99/2026')).toEqual({ store: '', purchasedOn: null, total: null, items: [] });
  });
});

describe('matchIngredient', () => {
  it('prefers the most specific name and ignores partial words', () => {
    expect(matchIngredient('CHERRY TOMATOES')?.name).toBe('cherry tomatoes');
    expect(matchIngredient('buttermilk')).toBeNull();
  });
});
