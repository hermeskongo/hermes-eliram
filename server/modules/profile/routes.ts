import { Hono, type Context } from 'hono'
import type { AppEnv } from '../../env'
import { hasSession } from '../auth/session'
import { previewProfile, publicProfile } from './store'

/* Le profil en ligne, ou l'aperçu (« ?apercu ») pour la personne connectée. */
export const findProfile = async (c: Context<AppEnv>) => (c.req.query('apercu') !== undefined && (await hasSession(c)) ? previewProfile(c.env) : publicProfile(c.env))

/* Comme pour les projets : le site ne le demande que si la page est arrivée sans. */
export const profile = new Hono<AppEnv>().get('/', async (c) => c.json({ profile: await findProfile(c) }))
