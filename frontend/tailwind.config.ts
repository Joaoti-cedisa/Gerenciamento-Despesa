import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cedisa: {
          navy: '#00123C',
          orange: '#DC3002',
          alert: '#ef4444',
          dda: '#3b82f6',
        },
      },
      fontFamily: {
        title: ['Sora', 'sans-serif'],
        body: ['Quicksand', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config
