import type { Context } from 'hono'
import { Hono } from 'hono'
import { AppError } from '../../core/errors'
import type { AppEnv } from '../../env'
import { hasSession } from '../auth/session'
import { cardOf, draftPage, projectPage, published } from './store'

/* La page d'un projet. Un brouillon n'existe que pour la personne connectée. */
export const findPage = async (c: Context<AppEnv>, slug: string) => (await projectPage(c.env, slug)) ?? ((await hasSession(c)) ? await draftPage(c.env, slug) : null)

/* Le site reçoit d'habitude ces données dans la page elle-même (server/site.ts) ;
   il ne les demande ici que si elles n'y sont pas. */
export const projects = new Hono<AppEnv>()
  .get('/', async (c) => c.json({ projects: (await published(c.env)).map(cardOf) }))
  .get('/:slug', async (c) => {
    const page = await findPage(c, c.req.param('slug'))
    if (!page) throw new AppError(404, 'Ce projet n’existe pas.')
    return c.json(page)
  })
