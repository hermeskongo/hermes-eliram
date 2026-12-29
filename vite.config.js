import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './', // le site construit marche depuis n'importe quel hebergeur statique
  plugins: [react()],
  build: {
    // Vite 8 viserait Safari 16.4 et plus : on garde les iPhone plus anciens.
    rolldownOptions: { input: ['index.html', 'admin.html'] }, // le site, et l'espace prive (/admin)
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
  },
  server: {
    // L'API tourne a cote (npm run dev:api) ; le site l'appelle a la meme adresse.
    // Forme longue voulue : la courte (une simple adresse) change l'hote transmis,
    // et l'API refuserait nos propres pages comme venant d'un autre site.
    proxy: { '/api': { target: 'http://localhost:8788' } },
  },
})
