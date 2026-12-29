/* Ce que Cloudflare fournit au serveur. */
export type Bindings = {
  DB: D1Database
  APP_SECRET: string
}

export type AppEnv = { Bindings: Bindings }
