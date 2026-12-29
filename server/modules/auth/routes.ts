import { Hono } from 'hono'
import { z } from 'zod'
import { verifyPassword } from '../../core/crypto'
import { AppError } from '../../core/errors'
import { limit } from '../../core/limits'
import { jsonBody, smallBody } from '../../core/validate'
import type { AppEnv } from '../../env'
import { closeSession, hasSession, openSession } from './session'

export const auth = new Hono<AppEnv>()
  .get('/', async (c) => c.json({ connected: await hasSession(c) }))
  .post('/', smallBody, jsonBody(z.object({ password: z.string() })), async (c) => {
    // L'essai est compté avant la vérification : en lancer cent à la fois n'aide pas.
    const reset = await limit(c, { name: 'connexion', max: 8, seconds: 900, message: 'Trop d’essais. Réessayez dans un quart d’heure.' })
    const { password } = c.req.valid('json')
    const right = password.length <= 200 && (await verifyPassword(password, c.env.ADMIN_PASSWORD_HASH))
    if (!right) throw new AppError(401, 'Mot de passe incorrect.')
    await reset()
    await openSession(c)
    return c.json({ connected: true })
  })
  .delete('/', async (c) => {
    await closeSession(c)
    return c.json({ connected: false })
  })
