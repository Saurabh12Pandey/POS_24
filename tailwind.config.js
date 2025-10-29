/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        swiggy: {
          50: '#fff5ed',
          100: '#ffe8d5',
          200: '#fecbaa',
          300: '#fca474',
          400: '#fa7640',
          500: '#f8571d',
          600: '#e93d11',
          700: '#c22b10',
          800: '#9a2516',
          900: '#7c2215',
        },
      },
    },
  },
  plugins: [],
};
