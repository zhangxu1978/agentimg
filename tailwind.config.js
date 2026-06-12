/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'bg-primary': '#1a1a2e',
        'bg-secondary': '#16213e',
        'bg-card': '#0f3460',
        'accent-blue': '#4361ee',
        'accent-purple': '#7b2cbf',
        'text-primary': '#e2e8f0',
        'text-secondary': '#94a3b8',
      },
    },
  },
  plugins: [],
};
