import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'
import { hashPassword } from './server/core/crypto.ts'

const PASSWORD = 'mot de passe des tests'

// Les tests tournent dans le moteur de Cloudflare, sur une base jetable créée
// avec les vraies migrations.
export default defineConfig(async () => ({
  plugins: [
    cloudflareTest({
      miniflare: {
        compatibilityDate: '2026-12-01',
        d1Databases: ['DB'],
        r2Buckets: ['IMAGES'],
        bindings: {
          APP_SECRET: 'secret-de-test',
          ADMIN_PASSWORD_HASH: await hashPassword(PASSWORD),
          TEST_PASSWORD: PASSWORD,
          TEST_MIGRATIONS: await readD1Migrations('./server/db/migrations'),
        },
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'], setupFiles: ['./tests/setup.ts'] },
}))
