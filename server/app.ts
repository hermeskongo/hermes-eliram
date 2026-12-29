import { Hono } from 'hono'
import { secureHeaders } from 'hono/secure-headers'
import { onError, onNotFound } from './core/errors'
import { requireConfig, sameOrigin } from './core/guards'
import type { AppEnv } from './env'
import { health } from './modules/health/routes'
import { requests } from './modules/requests/routes'

/*
  Le monolithe : un seul serveur, un dossier par brique dans modules/.
  Ajouter une brique = créer son dossier, puis la brancher ici avec .route().
*/
const base = new Hono<AppEnv>().basePath('/api')

base.use(secureHeaders())
base.use(async (c, next) => {
  await next()
  c.header('Cache-Control', 'no-store')
  c.header('X-Robots-Tag', 'noindex')
})
base.use(requireConfig)
base.use(sameOrigin)
base.onError(onError)
base.notFound(onNotFound)

// Enchaîné : c'est ce qui donne à l'espace privé les types exacts de l'API.
export const app = base.route('/health', health).route('/requests', requests)

export type AppType = typeof app
