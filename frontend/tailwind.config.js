/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 900: '#10231f', 800: '#18362b', 700: '#294b3b', 100: '#dfe8d4' },
        signal: { DEFAULT: '#d8f36a', dark: '#c4e65c' },
        mist: '#f5f7f3'
      },
      fontFamily: {
        display: ['Archivo', 'system-ui', 'sans-serif'],
        sans: ['"Public Sans"', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
}
