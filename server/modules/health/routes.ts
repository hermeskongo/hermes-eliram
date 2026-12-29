import { Hono } from 'hono'
import { database } from '../../db/client'
import { limits } from '../../db/schema'
import type { AppEnv } from '../../env'

/* Dit si le serveur répond ET si la base est là, avec ses tables. */
export const health = new Hono<AppEnv>().get('/', async (c) => {
  await database(c.env).select({ key: limits.key }).from(limits).limit(1)
  return c.json({ ok: true })
})
