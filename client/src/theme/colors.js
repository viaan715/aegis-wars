// Used via inline style, so Tailwind's JIT scanner doesn't need to see static class names.

/** bg (fill), text (label) and dot (accent). The values, light and dark, are in index.css. */
export const mealTypeColor = (mealType) => ({
  bg: `var(--${mealType}-bg)`,
  text: `var(--${mealType}-text)`,
  dot: `var(--${mealType}-dot)`,
});
