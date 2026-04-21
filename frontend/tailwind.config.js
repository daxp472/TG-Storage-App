/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0b1220',
        panel: '#111827',
        panelAlt: '#172033',
        border: '#243044',
        accent: '#2563eb',
        accentSoft: '#1d4ed8'
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(37, 99, 235, 0.18), 0 20px 50px rgba(0, 0, 0, 0.35)'
      },
      backgroundImage: {
        'hero-radial': 'radial-gradient(circle at top, rgba(37,99,235,0.18), transparent 40%), radial-gradient(circle at right, rgba(56,189,248,0.08), transparent 30%)'
      }
    }
  },
  plugins: []
};
