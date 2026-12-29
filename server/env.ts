import type { D1Database } from '@cloudflare/workers-types'

/* Ce que Cloudflare fournit au serveur. */
export type Bindings = {
  DB: D1Database
  APP_SECRET: string
  ADMIN_PASSWORD_HASH: string // empreinte du mot de passe (scripts/motdepasse.mjs)
}

export type AppEnv = { Bindings: Bindings }
