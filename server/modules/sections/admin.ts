import { Hono } from 'hono'
import type { ZodType } from 'zod'
import { jsonBody, maxBody } from '../../core/validate'
import type { Versioned } from '../../core/versions'
import type { AppEnv } from '../../env'
import { sectionRules } from './rules'
import { contents } from './store'

/* Les mêmes gestes pour chaque section ; chaque action renvoie le nouvel état de l'écran. */
function routes<C>(content: Versioned<C>, rules: ZodType<C>) {
  const body = [maxBody(60, 'Ce contenu est trop long.'), jsonBody(rules)] as const
  return new Hono<AppEnv>()
    .get('/', async (c) => c.json(await content.screen(c.env)))
    .put('/draft', ...body, async (c) => {
      await content.save(c.env, c.req.valid('json') as C)
      return c.json(await content.screen(c.env))
    })
    .delete('/draft', async (c) => {
      await content.drop(c.env)
      return c.json(await content.screen(c.env))
    })
    .post('/publish', ...body, async (c) => {
      await content.publish(c.env, c.req.valid('json') as C)
      return c.json(await content.screen(c.env))
    })
    .post('/versions/:id/restore', async (c) => {
      await content.restore(c.env, c.req.param('id'))
      return c.json(await content.screen(c.env))
    })
}

export const adminSections = new Hono<AppEnv>()
  .route('/services', routes(contents.services, sectionRules.services))
  .route('/parcours', routes(contents.parcours, sectionRules.parcours))
  .route('/outils', routes(contents.outils, sectionRules.outils))
