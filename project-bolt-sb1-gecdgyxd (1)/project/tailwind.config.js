/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f2f5f9',
          100: '#e3eaf3',
          200: '#c7d5e8',
          300: '#9bb6d5',
          400: '#6c93bd',
          500: '#4a76a4',
          600: '#375d89',
          700: '#2d4a6e',
          800: '#233a57',
          900: '#152740',
          950: '#0d1a2d',
        },
        teal: {
          50: '#eefbf6',
          100: '#d7f5ea',
          200: '#b0ead7',
          300: '#7cd8bd',
          400: '#47be9e',
          500: '#26a384',
          600: '#1a836b',
          700: '#176957',
          800: '#155347',
          900: '#12453c',
        },
        mint: {
          50: '#f2faf5',
          100: '#e2f4ea',
          200: '#c6e9d6',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Public Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(13,26,45,0.05), 0 8px 24px -12px rgba(13,26,45,0.18)',
        'card-hover': '0 2px 4px rgba(13,26,45,0.06), 0 16px 40px -16px rgba(13,26,45,0.28)',
      },
    },
  },
  plugins: [],
};
