/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}', './claude/index.html'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EFF7EC',
          100: '#DCEFD6',
          500: '#3F9142',
          700: '#1F6B33',
          800: '#17532A',
          900: '#0F3D1E',
        },
        ground: '#EEF4EA',
        line: '#CFDBC7',
        control: '#7A8B73',
        ink: '#1E2B1C',
        muted: '#53614D',
        yolk: '#FFC533',
        tomato: '#B0371C',
      },
      fontFamily: {
        sans: ['"Hanken Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Gabarito"', '"Hanken Grotesk"', 'ui-sans-serif', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
