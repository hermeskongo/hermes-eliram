import { and, eq, isNull } from 'drizzle-orm'
import { Hono } from 'hono'
import { AppError } from '../../core/errors'
import { limit } from '../../core/limits'
import { jsonBody, smallBody } from '../../core/validate'
import { database } from '../../db/client'
import { projects, reviews as table } from '../../db/schema'
import type { AppEnv, Bindings } from '../../env'
import { answer, isFrom } from './rules'
import { publishedReviews } from './store'

const find = async (env: Bindings, token: string) => {
  if (!/^[0-9a-f]{32}$/.test(token)) return null
  const [row] = await database(env)
    .select({ review: table, project: projects.name })
    .from(table)
    .leftJoin(projects, eq(projects.id, table.projectId))
    .where(eq(table.token, token))
  return row ?? null
}

/* Un lien sert une fois. Un avis en ligne ne peut plus changer dans le dos de personne. */
const isClosed = (review: typeof table.$inferSelect) => review.answeredAt !== null || review.status === 'publie'

/* Ce que voit le client en ouvrant son lien. Une fois l'avis envoyé, son contenu ne se relit plus ici. */
export async function invitation(env: Bindings, token: string) {
  const found = await find(env, token)
  if (!found) return null
  const { review, project } = found
  if (isClosed(review)) return { done: true as const, lang: review.lang }
  const { lang, author, company, quote, rating } = review
  return { done: false as const, lang, author, company, quote, rating, project: project ?? '' }
}

const gone = () => new AppError(404, 'Ce lien n’est plus valable.')

export const reviews = new Hono<AppEnv>()
  .get('/', async (c) => c.json({ reviews: await publishedReviews(c.env) }))
  .get('/invitation/:token', async (c) => {
    const found = await invitation(c.env, c.req.param('token'))
    if (!found) throw gone()
    return c.json({ invitation: found })
  })
  .post('/invitation/:token', smallBody, jsonBody(answer), async (c) => {
    await limit(c, { name: 'avis', max: 20, seconds: 3600, message: 'Trop d’essais. Réessayez dans une heure.' })
    const found = await find(c.env, c.req.param('token'))
    if (!found) throw gone()
    const words = c.req.valid('json')
    const now = new Date()
    // Les conditions sont dans l'écriture elle-même : deux envois au même instant, un seul passe.
    const saved = await database(c.env)
      .update(table)
      .set({ ...words, pull: isFrom(found.review.pull, words.quote) ? found.review.pull : '', answeredAt: now, updatedAt: now })
      .where(and(eq(table.id, found.review.id), eq(table.token, c.req.param('token')), isNull(table.answeredAt), eq(table.status, 'brouillon')))
      .returning({ id: table.id })
    if (!saved.length) throw new AppError(409, 'Cet avis a déjà été envoyé.')
    return c.json({ ok: true }, 201)
  })
