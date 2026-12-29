/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './admin.html', './src/**/*.{js,jsx}', './admin/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Les valeurs claires et sombres sont dans index.css.
        page: 'rgb(var(--page) / <alpha-value>)', // fond de la page
        muted: 'rgb(var(--muted) / <alpha-value>)', // grandes cartes
        card: 'rgb(var(--card) / <alpha-value>)', // surfaces posees sur une carte
        ink: 'rgb(var(--ink) / <alpha-value>)', // texte et boutons pleins
        onink: 'rgb(var(--onink) / <alpha-value>)', // texte sur un bouton plein
        soft: 'rgb(var(--soft) / <alpha-value>)', // texte secondaire
        line: 'rgb(var(--line) / <alpha-value>)',
        night: 'rgb(var(--night) / <alpha-value>)', // barre de navigation, panneaux sombres
        accent: 'rgb(var(--accent) / <alpha-value>)', // coches, interrupteurs, barres
        accentsoft: 'rgb(var(--accentsoft) / <alpha-value>)',
        accentink: 'rgb(var(--accentink) / <alpha-value>)', // texte bleu lisible
        danger: 'rgb(var(--danger) / <alpha-value>)', // erreurs de formulaire
        coal: '#0C1118', // texte sur un bouton toujours blanc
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
