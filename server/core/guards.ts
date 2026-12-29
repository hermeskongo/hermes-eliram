import type { MiddlewareHandler } from 'hono'
import type { AppEnv } from '../env'
import { AppError } from './errors'

/* Un réglage oublié à la mise en ligne doit se voir tout de suite, pas affaiblir
   la sécurité en silence. */
export const requireConfig: MiddlewareHandler<AppEnv> = async (c, next) => {
  const missing = (['DB', 'IMAGES', 'APP_SECRET', 'ADMIN_PASSWORD_HASH'] as const).filter((name) => !c.env[name])
  if (missing.length) throw new Error(`Configuration incomplète : ${missing.join(', ')}`)
  await next()
}

/* Une écriture doit venir de nos propres pages, pas d'un autre site. */
export const sameOrigin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const reads = c.req.method === 'GET' || c.req.method === 'HEAD'
  if (!reads && c.req.header('Origin') !== new URL(c.req.url).origin) throw new AppError(403, 'Origine refusée.')
  await next()
}
