/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 900: '#0E2238', 800: '#15304D', 700: '#1E4167', 100: '#DCE5EF' },
        signal: { DEFAULT: '#F2B705', dark: '#C99700' },
        mist: '#EDF1F5'
      },
      fontFamily: {
        display: ['Archivo', 'system-ui', 'sans-serif'],
        sans: ['"Public Sans"', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
}
