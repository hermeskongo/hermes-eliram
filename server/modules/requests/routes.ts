import { Hono } from 'hono'
import { AppError } from '../../core/errors'
import { limit } from '../../core/limits'
import { jsonBody, smallBody } from '../../core/validate'
import { database } from '../../db/client'
import { requests as table } from '../../db/schema'
import type { AppEnv } from '../../env'
import { newRequest } from './rules'

export const requests = new Hono<AppEnv>().post('/', smallBody, jsonBody(newRequest), async (c) => {
  const { website, ...request } = c.req.valid('json')
  // On le dit, au lieu de faire semblant d'accepter : si le navigateur d'une vraie
  // personne a rempli ce champ tout seul, elle saura que rien n'est parti.
  if (website) throw new AppError(400, 'L’envoi a été refusé. Écrivez-moi plutôt sur WhatsApp.')

  await limit(c, {
    name: 'demande',
    max: 5,
    seconds: 3600,
    message: 'Vous avez déjà envoyé plusieurs demandes. Réessayez dans une heure, ou écrivez-moi sur WhatsApp.',
  })

  const now = new Date()
  await database(c.env).insert(table).values({ ...request, createdAt: now, updatedAt: now })
  return c.json({ ok: true }, 201)
})
