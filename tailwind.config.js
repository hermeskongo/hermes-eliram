/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0C1118', // texte et boutons
        night: '#0F151E', // barre de navigation, panneaux sombres
        soft: '#626A74', // texte secondaire (5.4:1 sur blanc)
        muted: '#F4F4F2', // fond des cartes
        line: '#E6E6E3',
        accent: '#2F86CB', // coches, interrupteurs, barres
        accentsoft: '#E3F0FA',
        accentink: '#1B5F96', // texte bleu lisible (6.6:1 sur blanc)
      },
      fontFamily: {
        sans: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        tile: '0 1px 2px rgb(12 17 24 / 0.05), 0 6px 18px -8px rgb(12 17 24 / 0.12)',
        window: '0 24px 60px -24px rgb(16 50 82 / 0.35)',
      },
    },
  },
  plugins: [],
}
