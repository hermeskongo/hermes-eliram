import { Hono } from 'hono'
import { secureHeaders } from 'hono/secure-headers'
import { commonRoute } from './common'
import { onError, onNotFound } from './core/errors'
import { requireConfig, sameOrigin } from './core/guards'
import type { AppEnv } from './env'
import { adminArticles } from './modules/articles/admin'
import { articles } from './modules/articles/routes'
import { auth } from './modules/auth/routes'
import { requireSession } from './modules/auth/session'
import { adminDocuments, adminImages } from './modules/files/admin'
import { health } from './modules/health/routes'
import { adminProfile } from './modules/profile/admin'
import { adminProjects } from './modules/projects/admin'
import { projects } from './modules/projects/routes'
import { adminRequests } from './modules/requests/admin'
import { requests } from './modules/requests/routes'
import { adminReviews } from './modules/reviews/admin'
import { reviews } from './modules/reviews/routes'
import { adminSections } from './modules/sections/admin'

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

/* Tout ce qui est branché ici exige d'être connecté : une nouvelle brique de
   l'espace privé n'a rien à ajouter pour être protégée. */
const admin = new Hono<AppEnv>()
  .use(requireSession)
  .route('/requests', adminRequests)
  .route('/projects', adminProjects)
  .route('/reviews', adminReviews)
  .route('/articles', adminArticles)
  .route('/profile', adminProfile)
  .route('/sections', adminSections)
  .route('/images', adminImages)
  .route('/documents', adminDocuments)

// Enchaîné : c'est ce qui donne à l'espace privé les types exacts de l'API.
export const app = base
  .route('/health', health)
  .route('/requests', requests)
  .route('/projects', projects)
  .route('/reviews', reviews)
  .route('/articles', articles)
  .route('/common', commonRoute)
  .route('/session', auth)
  .route('/admin', admin)

export type AppType = typeof app
