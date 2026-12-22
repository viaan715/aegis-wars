/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}', './claude/index.html'],
  theme: {
    extend: {
      // Light and dark values are in src/index.css.
      colors: Object.fromEntries(
        [
          'ground', 'panel', 'field', 'bar', 'on-bar', 'mark', 'glass', 'banner', 'flood', 'on-flood', 'line', 'control', 'ink', 'muted', 'link', 'tint',
          'primary', 'primary-hover', 'on-primary', 'yolk', 'yolk-hover', 'on-yolk', 'tomato', 'error', 'on-error',
        ].map((name) => [name, `rgb(var(--${name}) / <alpha-value>)`])
      ),
      fontFamily: {
        // One family in two widths: headings and big numbers are set wide in index.css.
        sans: ['"Mona Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Mona Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
