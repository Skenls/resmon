/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Every colour is a CSS variable (see src/index.css) so light and dark
      // share one set of utilities. The same variables feed the canvas charts.
      colors: {
        paper: 'var(--paper)',
        sheet: 'var(--sheet)',
        ink: 'var(--ink)',
        'ink-2': 'var(--ink-2)',
        'ink-3': 'var(--ink-3)',
        grid: 'var(--grid)',
        'grid-major': 'var(--grid-major)',
        alert: 'var(--alert)',
        pen: {
          cpu: 'var(--pen-cpu)',
          mem: 'var(--pen-mem)',
          disk: 'var(--pen-disk)',
          net: 'var(--pen-net)',
        },
      },
      fontFamily: {
        sans: ['"Archivo Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
