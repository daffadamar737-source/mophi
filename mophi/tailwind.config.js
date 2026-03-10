/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        pln: { 50:'#e8f0f9', 100:'#c5d8f0', 500:'#0f6fc6', 700:'#0b4f8a', 900:'#07305a' }
      },
      fontFamily: { sans: ['Plus Jakarta Sans', 'sans-serif'], mono: ['JetBrains Mono', 'monospace'] }
    }
  },
  plugins: []
}
