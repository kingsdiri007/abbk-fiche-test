/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ABBK Brand Colors
        abbk: {
          red: '#E63946',      // Main red from logo
          darkred: '#C1121F',  // Darker red
          black: '#1A1A1A',    // Logo black
          gray: '#6C757D',     // Secondary gray
          light: '#F8F9FA',    // Light background
        },
        // Override default colors to use ABBK theme
        primary: {
          50: '#FFE5E8',
          100: '#FFCCD0',
          200: '#FF99A1',
          300: '#FF6672',
          400: '#FF3343',
          500: '#E63946',  // Main ABBK red
          600: '#C1121F',
          700: '#9D0E19',
          800: '#780B13',
          900: '#54080D',
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'bounce': 'bounce 1s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        bounce: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        }
      },
    },
  },
  plugins: [],
}