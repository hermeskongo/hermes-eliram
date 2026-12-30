import type { Context } from 'hono'
import { Hono } from 'hono'
import { AppError } from '../../core/errors'
import type { AppEnv } from '../../env'
import { hasSession } from '../auth/session'
import { publishedReviews } from '../reviews/store'
import { cardOf, draftPage, projectPage, published } from './store'

/* La page d'un projet. Un brouillon n'existe que pour la personne connectée. */
export async function findPage(c: Context<AppEnv>, slug: string) {
  const page = (await projectPage(c.env, slug)) ?? ((await hasSession(c)) ? await draftPage(c.env, slug) : null)
  if (!page) return null
  const all = await publishedReviews(c.env).catch((error) => (console.error(error), [])) // la page vaut mieux que rien sans ses avis
  return { ...page, reviews: all.filter((r) => r.project?.slug === slug) }
}

/* Le site reçoit d'habitude ces données dans la page elle-même (server/site.ts) ;
   il ne les demande ici que si elles n'y sont pas. */
export const projects = new Hono<AppEnv>()
  .get('/', async (c) => c.json({ projects: (await published(c.env)).map(cardOf) }))
  .get('/:slug', async (c) => {
    const page = await findPage(c, c.req.param('slug'))
    if (!page) throw new AppError(404, 'Ce projet n’existe pas.')
    return c.json(page)
  })
