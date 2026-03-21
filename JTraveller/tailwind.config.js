/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './App.tsx',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // 极简风格：主色深灰、浅灰背景、低饱和强调色
        primary: '#5B7A8C',
        secondary: '#6B7280',
        background: '#F3F4F6',
        surface: '#FFFFFF',
        border: '#E5E7EB',
        'text-primary': '#1F2937',
        'text-secondary': '#6B7280',
        'text-hint': '#9CA3AF',
      },
      borderRadius: {
        'card': '20px',
        'card-sm': '12px',
        'pill': '999px',
      },
      spacing: {
        '18': '72px',
        '22': '88px',
      },
    },
  },
  plugins: [],
};
