module.exports = {
  content: [
    "./index.html",
    "./js/**/*.js"
  ],
  theme: {
    extend: {
      colors: {
        doom: {
          void: '#05080b',
          charcoal: '#0b1116',
          panel: '#10181f',
          surface: '#16212b',
          steel: '#94a3b8',
          silver: '#e2e8f0',
          emerald: '#10b981',
          glow: '#34d399',
          cloak: '#064e3b',
          gold: '#f59e0b',
          amber: '#fbbf24',
          crimson: '#e62429'
        },
        neon: {
          pink: '#10b981',
          cyan: '#34d399',
          purple: '#334155',
          yellow: '#fbbf24',
          dark: '#05080b',
          card: '#10181f'
        }
      },
      fontFamily: {
        display: ['Cinzel', 'Rajdhani', 'serif'],
        heading: ['Rajdhani', 'sans-serif'],
        arcade: ['"Press Start 2P"', 'monospace'],
        sans: ['Inter', 'sans-serif'],
        mono: ['Courier New', 'monospace']
      }
    }
  },
  plugins: [],
}