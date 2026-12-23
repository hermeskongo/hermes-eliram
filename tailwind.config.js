/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Warm-paper light world. Color lives only inside the code panels.
        paper: '#f2f0ea',
        paper2: '#eae6dc',
        ink: '#17150f',
        graphite: '#3a372e',
        muted: '#726c60',   // 4.57:1 sur le papier — plancher du texte lisible
        faint: '#a8a293',   // 2.23:1 — reserve aux marques decoratives, jamais au texte
        line: '#e0dbcd',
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
        // Accent : bleu ciel (choisi le 23/12/2026, il remplace l'orange) et brun cacao.
        ember: '#54A4DD',    // bleu d'accent : boutons, mots en italique, traits
        ember2: '#3B8BC6',   // bleu plus soutenu : survol, ombres
        clay: '#54A4DD',     // meme bleu sur le brun (6.5:1)
        cocoa: '#24150D',    // sections sombres
        cocoa2: '#3A2417',
        sand: '#EDE3D3',     // texte sur le brun
        olive2: '#3A4230',   // carte d'avis : l'olive éclairci de 6 % de sable (le voile du bas s'y fond)
        olive: '#2E3826',    // fond des temoignages (vert sous-bois, s'accorde au brun)
        dune: '#E7D8C0',     // fond sable des services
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
