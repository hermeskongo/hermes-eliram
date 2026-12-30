import { desc, eq, notInArray } from 'drizzle-orm'
import { Hono } from 'hono'
import { settle } from '../../core/backup'
import { AppError } from '../../core/errors'
import { idOf, jsonBody, maxBody } from '../../core/validate'
import { database } from '../../db/client'
import { profile, profileVersions, type ProfileContent } from '../../db/schema'
import type { AppEnv, Bindings } from '../../env'
import { sweepFiles } from '../files/store'
import { availability, profileContent } from './rules'
import { everything, saveBackup } from './store'

const KEPT = 11 // la version en ligne, et dix pour revenir en arrière
const notFound = () => new AppError(404, 'Cette version n’existe plus.')
const same = (a: ProfileContent, b: ProfileContent) => JSON.stringify(a) === JSON.stringify(b)

/* Tout ce que montre l'écran Profil : chaque action renvoie son nouvel état. */
async function screen(env: Bindings) {
  const { state, live, history } = await everything(env)
  const { available, availableNote, busyNote, draft } = state
  return { live, draft, availability: { available, availableNote, busyNote }, previous: history.slice(1).filter((v) => !same(v.content, live.content)) }
}

/* D'un seul coup : la nouvelle version en ligne, et le brouillon effacé. */
async function publish(env: Bindings, content: ProfileContent): Promise<void> {
  const db = database(env)
  const kept = db.select({ id: profileVersions.id }).from(profileVersions).orderBy(desc(profileVersions.id)).limit(KEPT)
  await db.batch([
    db.insert(profileVersions).values({ content, publishedAt: new Date() }),
    db.update(profile).set({ draft: null }),
    db.delete(profileVersions).where(notInArray(profileVersions.id, kept)),
  ])
  await settle(saveBackup(env), sweepFiles(env))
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
    const content = c.req.valid('json')
    const { live } = await everything(c.env, 1)
    await database(c.env).update(profile).set({ draft: same(content, live.content) ? null : content })
    return c.json(await screen(c.env))
  })
  .delete('/draft', async (c) => {
    await database(c.env).update(profile).set({ draft: null })
    await settle(sweepFiles(c.env))
    return c.json(await screen(c.env))
  })
  .post('/publish', ...body, async (c) => {
    await publish(c.env, c.req.valid('json'))
    return c.json(await screen(c.env))
  })
  .post('/versions/:id/restore', async (c) => {
    const { state } = await everything(c.env, 1)
    if (state.draft) throw new AppError(409, 'Publiez ou abandonnez d’abord vos modifications.')
    const [version] = await database(c.env).select().from(profileVersions).where(eq(profileVersions.id, idOf(c.req.param('id'), notFound)))
    if (!version) throw notFound()
    await publish(c.env, version.content)
    return c.json(await screen(c.env))
  })
