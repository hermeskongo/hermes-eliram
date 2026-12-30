import { Hono } from 'hono'
import { AppError } from '../../core/errors'
import { maxBody } from '../../core/validate'
import type { AppEnv } from '../../env'
import { openFile, storeFile } from './store'

export const adminImages = new Hono<AppEnv>().post('/', maxBody(4096, 'Cette image est trop lourde.'), async (c) =>
  c.json({ src: `/images/${await storeFile(c.env, 'image', await c.req.arrayBuffer())}` }, 201)
)

/* Les PDF (CV). Celui qui n'est pas encore en ligne ne s'ouvre que d'ici. */
export const adminDocuments = new Hono<AppEnv>()
  .post('/', maxBody(5120, 'Ce PDF est trop lourd : 5 Mo au plus.'), async (c) => c.json({ name: await storeFile(c.env, 'pdf', await c.req.arrayBuffer()) }, 201))
  .get('/:name', async (c) => {
    const file = await openFile(c.env, 'pdf', c.req.param('name'), 'private, no-store')
    if (!file) throw new AppError(404, 'Ce fichier n’existe plus.')
    return file
  })
