// Used via inline style, so Tailwind's JIT scanner doesn't need to see static class names.

/** bg (fill), text (label) and dot (accent). The values, light and dark, are in index.css. */
export const mealTypeColor = (mealType) => ({
  bg: `var(--${mealType}-bg)`,
  text: `var(--${mealType}-text)`,
  dot: `var(--${mealType}-dot)`,
});

const CATEGORY_DOTS = {
  produce: '#4ADE80',
  dairy: '#FDE047',
  meat: '#F87171',
  seafood: '#22D3EE',
  bakery: '#D9A066',
  pantry: '#BFB65A',
  frozen: '#7DD3FC',
  spices: '#F0653C',
  other: '#A78BFA',
};

export const categoryDot = (category) => CATEGORY_DOTS[category] ?? '#94A3B8';
