import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

// Les tests tournent dans le moteur de Cloudflare, sur une base jetable créée
// avec les vraies migrations.
export default defineConfig(async () => ({
  plugins: [
    cloudflareTest({
      miniflare: {
        compatibilityDate: '2026-12-01',
        d1Databases: ['DB'],
        bindings: {
          APP_SECRET: 'secret-de-test',
          TEST_MIGRATIONS: await readD1Migrations('./server/db/migrations'),
        },
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'], setupFiles: ['./tests/setup.ts'] },
}))
