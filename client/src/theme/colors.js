// Each entry: bg (chip fill), text (chip label), border/dot (accent).
// Used via inline style so Tailwind's JIT scanner doesn't need to see static class names.

export const MEAL_TYPE_COLORS = {
  breakfast: { bg: '#FFF1CC', text: '#6B4300', dot: '#FFC533' },
  lunch: { bg: '#E1F1D6', text: '#2A5716', dot: '#5FAE3B' },
  dinner: { bg: '#ECE3F6', text: '#4F2A7C', dot: '#6B3FA0' },
  snack: { bg: '#FDE3DC', text: '#8F2A12', dot: '#F2674A' },
};

export const CATEGORY_COLORS = {
  produce: { bg: '#E7F6E0', text: '#166534', dot: '#4ADE80' },
  dairy: { bg: '#FFF8DB', text: '#854D0E', dot: '#FDE047' },
  meat: { bg: '#FDE2E1', text: '#991B1B', dot: '#F87171' },
  seafood: { bg: '#DFF7F6', text: '#0E7490', dot: '#22D3EE' },
  bakery: { bg: '#F5E6D3', text: '#78350F', dot: '#D9A066' },
  pantry: { bg: '#F0EEDB', text: '#4D4A1F', dot: '#BFB65A' },
  frozen: { bg: '#E6F4FB', text: '#1E4E6B', dot: '#7DD3FC' },
  spices: { bg: '#FBDCCB', text: '#9A3412', dot: '#F0653C' },
  other: { bg: '#EDEBF5', text: '#4C1D95', dot: '#A78BFA' },
};

const FALLBACK = { bg: '#F1F5F9', text: '#334155', dot: '#94A3B8' };

export function mealTypeColor(mealType) {
  return MEAL_TYPE_COLORS[mealType] ?? FALLBACK;
}
export function categoryColor(category) {
  return CATEGORY_COLORS[category] ?? FALLBACK;
}
