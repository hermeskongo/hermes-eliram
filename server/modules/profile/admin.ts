import { Hono } from 'hono'
import { settle } from '../../core/backup'
import { jsonBody, maxBody } from '../../core/validate'
import { database } from '../../db/client'
import { profile } from '../../db/schema'
import type { AppEnv, Bindings } from '../../env'
import { availability, profileContent } from './rules'
import { content, saveBackup, state } from './store'

/* Tout ce que montre l'écran Profil : chaque action renvoie son nouvel état. */
async function screen(env: Bindings) {
  const [versions, { available, availableNote, busyNote }] = await Promise.all([content.screen(env), state(env)])
  return { ...versions, availability: { available, availableNote, busyNote } }
}

const body = [maxBody(40, 'Ce profil est trop long.'), jsonBody(profileContent)] as const

export const adminProfile = new Hono<AppEnv>()
  .get('/', async (c) => c.json(await screen(c.env)))
  .put('/availability', maxBody(4), jsonBody(availability), async (c) => {
    await database(c.env).update(profile).set(c.req.valid('json'))
    await settle(saveBackup(c.env))
    return c.json(await screen(c.env))
  })
  .put('/draft', ...body, async (c) => {
    await content.save(c.env, c.req.valid('json'))
    return c.json(await screen(c.env))
  })
  .delete('/draft', async (c) => {
    await content.drop(c.env)
    return c.json(await screen(c.env))
  })
  .post('/publish', ...body, async (c) => {
    await content.publish(c.env, c.req.valid('json'))
    return c.json(await screen(c.env))
  })
  .post('/versions/:id/restore', async (c) => {
    await content.restore(c.env, c.req.param('id'))
    return c.json(await screen(c.env))
  })
