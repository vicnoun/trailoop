import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f3f8f3',
          100: '#dcebdc',
          200: '#b8d8b9',
          300: '#8cc18e',
          400: '#5fa663',
          500: '#3f8b44',
          600: '#306f35',
          700: '#27572c',
          800: '#214625',
          900: '#1c3a20'
        }
      },
      fontFamily: {
        sans: ['system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
export default config;
