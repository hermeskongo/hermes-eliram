import type { D1Database, Fetcher, R2Bucket } from '@cloudflare/workers-types'

/* Ce que Cloudflare fournit au serveur. */
export type Bindings = {
  DB: D1Database
  IMAGES: R2Bucket // les images envoyées depuis l'espace privé, et la copie de secours
  ASSETS: Fetcher // les fichiers du site construit
  APP_SECRET: string
  ADMIN_PASSWORD_HASH: string // empreinte du mot de passe (scripts/motdepasse.mjs)
}

export type AppEnv = { Bindings: Bindings }
