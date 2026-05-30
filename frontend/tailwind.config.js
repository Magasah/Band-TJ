/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        luxury: {
          bg: '#0B0B0C', // deep obsidian black
          card: '#121214', // slate card
          cardHover: '#18181C',
          border: '#1F1F23',
          borderHighlight: '#2E2E35',
          gold: '#D4AF37', // metallic gold accent
          goldHover: '#C59B27',
          neonCyan: '#06B6D4', // cyan glow for TWA
          neonPurple: '#8B5CF6', // purple glow for PS5
          neonGreen: '#10B981', // green for football fields
          textMuted: '#9CA3AF',
          textMain: '#F3F4F6'
        }
      },
      boxShadow: {
        'glow-cyan': '0 0 15px rgba(6, 182, 212, 0.15)',
        'glow-purple': '0 0 15px rgba(139, 92, 246, 0.15)',
        'glow-green': '0 0 15px rgba(16, 185, 129, 0.15)',
        'gold-inner': 'inset 0 0 10px rgba(212, 175, 55, 0.1)'
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
