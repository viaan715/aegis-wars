import { describe, it, expect } from 'vitest';
import { convert, foodKey, toShop } from './foods.js';

describe('foodKey', () => {
  it('matches everyday names to recipe names, but not different foods', () => {
    expect(foodKey('onions')).toBe(foodKey('yellow onion'));
    expect(foodKey('Whole milk')).toBe(foodKey('milk'));
    expect(foodKey('parmesan')).toBe(foodKey('parmesan cheese'));
    expect(foodKey('牛乳')).not.toBe(foodKey('卵'));
    for (const [a, b] of [['milk', 'coconut milk'], ['butter', 'peanut butter'], ['potato', 'sweet potato'], ['cream', 'cream cheese'], ['garlic bread', 'garlic'], ['pancake mix', 'gluten-free pancake mix']]) {
      expect(foodKey(a)).not.toBe(foodKey(b));
    }
  });
});

describe('amounts', () => {
  it('converts between measures of the same kind, however they are written', () => {
    expect(convert(1, 'gallon', 'cup')).toBe(16);
    expect(convert(2, 'Tablespoons', 'tsp')).toBe(6);
    expect(convert(1.5, 'lbs.', 'oz')).toBe(24);
    expect(convert(1, 'litre', 'cup')).toBeCloseTo(4.23, 1);
    expect(convert(1, 'dozen', 'each')).toBe(12);
    expect(convert(2, 'packages', 'package')).toBe(2);
    expect(convert(1, 'package', 'cup')).toBeNull();
    expect(convert(8, 'oz', 'cup')).toBeNull();
  });

  it('writes amounts the way they are bought, never less than needed', () => {
    const amounts = [[14, 'tbsp', 1, 'cup'], [5, 'tsp', 1.67, 'tbsp'], [0.5, 'tsp', 0.5, 'tsp'], [1 / 3, 'cup', 0.33, 'cup'], [20, 'oz', 1.25, 'lb'], [12, 'oz', 12, 'oz'], [2.5, 'each', 3, 'each'], [150, 'g', 150, 'g']];
    for (const [quantity, unit, q, u] of amounts) expect(toShop(quantity, unit)).toEqual({ quantity: q, unit: u });
  });
});
