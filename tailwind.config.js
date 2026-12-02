/** @type {import('tailwindcss').Config} */
export default {
  content: { relative: true, files: ['./index.html', './src/**/*.{ts,tsx}'] },
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--paper) / <alpha-value>)',
        sheet: 'rgb(var(--sheet) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        rule: 'rgb(var(--rule) / <alpha-value>)',
        wine: 'rgb(var(--wine) / <alpha-value>)',
        'wine-soft': 'rgb(var(--wine-soft) / <alpha-value>)',
        gold: 'rgb(var(--gold) / <alpha-value>)',
        sage: 'rgb(var(--sage) / <alpha-value>)',
        slate: 'rgb(var(--slate) / <alpha-value>)',
        'chart-struggle': 'rgb(var(--chart-struggle) / <alpha-value>)',
        'chart-solid': 'rgb(var(--chart-solid) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 0 rgb(var(--rule) / 0.6), 0 8px 24px -16px rgb(var(--ink) / 0.25)',
      },
    },
  },
  plugins: [],
};
