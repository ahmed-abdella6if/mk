/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Extracted from the MK logo (#BA8A3C) + warm neutrals from the brand photography
        gold: {
          50: '#FBF6EC', 100: '#F5EAD3', 200: '#EAD3A6', 300: '#DDB876', 400: '#CDA055',
          500: '#BA8A3C', 600: '#9E7230', 700: '#7F5A27', 800: '#5E4220', 900: '#3F2C17',
        },
        cream: { DEFAULT: '#FBF7F0', 100: '#F6EFE3', 200: '#EFE4D2' },
        espresso: { DEFAULT: '#2B1A10', 700: '#3A2416', 600: '#4E3322', 500: '#6B4A35', 400: '#8C6C56' },
      },
      fontFamily: {
        sans: ['Tajawal', 'system-ui', 'sans-serif'],
        display: ['"El Messiri"', 'Tajawal', 'serif'],
        latin: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(63, 44, 23, 0.18)',
        lift: '0 22px 45px -18px rgba(63, 44, 23, 0.35)',
      },
      keyframes: {
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(14px)' }, '100%': { opacity: 1, transform: 'none' } },
        shimmer: { '0%': { backgroundPosition: '-400px 0' }, '100%': { backgroundPosition: '400px 0' } },
        pop: { '0%': { transform: 'scale(.9)', opacity: 0 }, '100%': { transform: 'scale(1)', opacity: 1 } },
      },
      animation: {
        fadeUp: 'fadeUp .6s cubic-bezier(.2,.7,.2,1) both',
        shimmer: 'shimmer 1.4s linear infinite',
        pop: 'pop .25s ease-out both',
      },
    },
  },
  plugins: [],
}
