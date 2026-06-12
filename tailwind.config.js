/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'bg-primary': '#ffffff',
        'bg-secondary': '#f8fafc',
        'bg-card': '#f1f5f9',
        'bg-input': '#ffffff',
        'text-primary': '#1e293b',
        'text-secondary': '#64748b',
        'border-color': '#e2e8f0',
        'accent-color': '#7c3aed',
        'user-bubble': '#7c3aed',
        'agent-bubble': '#e2e8f0',
      },
    },
  },
  plugins: [],
};
