/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fffaf6',
          100: '#f9eee6',
          200: '#efd9ca',
          300: '#dfb99f',
          400: '#c98c66',
          500: '#a96c45',
          600: '#9a623e',
          700: '#7a4b30',
          800: '#62402d',
          900: '#513627',
        },
        secondary: {
          50: '#f6f7f3',
          100: '#ecefe6',
          200: '#d9decd',
          300: '#b8c1a7',
          400: '#9daa89',
          500: '#8d9c7a',
          600: '#728061',
          700: '#5c684f',
          800: '#4b5542',
          900: '#3f4738',
        },
        cream: {
          50: '#fffdf9',
          100: '#fbf7f1',
          200: '#f7f0e8',
        },
        peach: {
          300: '#f2c3af',
          500: '#e8a184',
        },
        ink: {
          DEFAULT: '#513627',
          soft: '#624332',
          muted: '#8a7668',
        },
        line: '#e9ded2',
      },
      fontFamily: {
        sans: ['Tahoma', 'Arial', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 12px 40px rgba(81, 54, 39, 0.08)',
        card: '0 6px 24px rgba(81, 54, 39, 0.07)',
      },
      borderRadius: {
        store: '14px',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
