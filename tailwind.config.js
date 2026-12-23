/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Univers bleu (23/12/2026) : fond creme, encre bleu nuit, accent bleu ciel.
        paper: '#f2f0ea',
        paper2: '#eae6dc',
        ink: '#121A24',
        graphite: '#33404F',
        muted: '#5F6B7A',   // 4.76:1 sur le papier — plancher du texte lisible
        faint: '#A3ABB5',   // 2.04:1 — reserve aux marques decoratives, jamais au texte
        line: '#DDDCD6',
        // Code-editor (GitHub-dark-ish) palette for the signature panels.
        code: {
          bg: '#0f1117',
          bar: '#0a0c11',
          gutter: '#7d8492',   // 5.20:1 sur le fond du panneau
          text: '#e6edf3',
          comment: '#8b949e',
          kw: '#ff7b72',
          str: '#7ee787',
          num: '#ffa657',
          fn: '#79c0ff',
        },
        good: '#3fb950',
        // Accent bleu ciel et sections sombres en bleu nuit / bleu ocean.
        // (Les noms cocoa, olive, sand, dune datent de l'ancien theme chaud.)
        ember: '#54A4DD',    // bleu d'accent : boutons, mots en italique, traits
        ember2: '#3B8BC6',   // bleu plus soutenu : survol, ombres
        clay: '#54A4DD',     // meme bleu sur le bleu nuit (5.9:1)
        cocoa: '#0E2236',    // bleu nuit : sections sombres, pied de page
        cocoa2: '#173452',
        sand: '#E6EEF5',     // texte clair sur le bleu nuit (13.8:1)
        olive2: '#23507A',   // carte d'avis, un ton au-dessus du fond
        olive: '#1B4266',    // bleu ocean : fond des temoignages
        dune: '#DCE7F0',     // bleu tres pale : fond des services
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        serif: ['"Instrument Serif"', 'ui-serif', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}
