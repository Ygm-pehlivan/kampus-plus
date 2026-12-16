/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
      colors: {
        navy: { 50: '#EEF2FA', 100: '#D9E1F2', 200: '#B3C3E3', 300: '#7F98CC', 400: '#4A68AC', 500: '#243F7F', 600: '#14295F', 700: '#0E1F4A', 800: '#0A1738', 900: '#060E24' },
        turq: { 50: '#E6FAFB', 100: '#C2F2F5', 200: '#8AE5EB', 300: '#4DD3DC', 400: '#1FBFCB', 500: '#0EA5B1', 600: '#0B8590', 700: '#0A6B74' },
      },
      boxShadow: { card: '0 2px 12px rgba(14,31,74,0.07)', pop: '0 10px 30px rgba(14,31,74,0.18)' },
      keyframes: {
        up: { from: { opacity: 0, transform: 'translateY(10px)' }, to: { opacity: 1, transform: 'none' } },
        pop: { from: { opacity: 0, transform: 'scale(.96)' }, to: { opacity: 1, transform: 'none' } },
        sheet: { from: { transform: 'translateY(100%)' }, to: { transform: 'none' } },
      },
      animation: { up: 'up .3s ease-out both', pop: 'pop .2s ease-out both', sheet: 'sheet .28s cubic-bezier(.2,.8,.2,1) both' },
    },
  },
  plugins: [],
};
