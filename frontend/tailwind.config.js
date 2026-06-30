/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f7ff',
          100: '#e0effe',
          200: '#bae2fd',
          300: '#7cc8fc',
          400: '#38abfa',
          500: '#0e90eb',
          600: '#0272ca',
          700: '#025ba3',
          800: '#074e87',
          900: '#0c4170',
          950: '#082949',
        },
        accent: {
          50: '#f2fcf9',
          100: '#d5f7ed',
          200: '#abeeda',
          300: '#75dec2',
          400: '#41c5a5',
          500: '#27a88a',
          600: '#1d886f',
          700: '#1a6d5a',
          800: '#185749',
          900: '#17483e',
          950: '#0b2b25',
        }
      }
    },
  },
  plugins: [],
}
