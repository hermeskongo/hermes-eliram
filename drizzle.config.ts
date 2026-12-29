import { defineConfig } from 'drizzle-kit'

// `npm run db:generate` compare le schéma aux migrations et écrit la suivante.
// Wrangler les applique (db:migrate) : drizzle-kit n'a pas besoin d'accéder à la base.
export default defineConfig({
  dialect: 'sqlite',
  schema: './server/db/schema.ts',
  out: './server/db/migrations',
})
