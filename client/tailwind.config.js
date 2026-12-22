/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}', './claude/index.html'],
  theme: {
    extend: {
      // Light and dark values are in src/index.css.
      colors: Object.fromEntries(
        [
          'ground', 'panel', 'field', 'bar', 'banner', 'line', 'control', 'ink', 'muted', 'link', 'tint',
          'primary', 'primary-hover', 'on-primary', 'yolk', 'yolk-hover', 'on-yolk', 'tomato', 'error', 'on-error',
        ].map((name) => [name, `rgb(var(--${name}) / <alpha-value>)`])
      ),
      fontFamily: {
        sans: ['"Hanken Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Gabarito"', '"Hanken Grotesk"', 'ui-sans-serif', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
