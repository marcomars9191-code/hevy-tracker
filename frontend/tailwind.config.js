/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        hevy: {
          bg: '#0B0E14',
          card: '#131822',
          elevated: '#1B2230',
          border: '#252E40',
          blue: '#2563EB',
          blueHover: '#1D4ED8',
          accent: '#38BDF8',
          success: '#10B981',
          gold: '#F59E0B'
        }
      }
    }
  },
  plugins: []
};
