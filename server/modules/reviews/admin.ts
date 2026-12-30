import { asc, eq, min } from 'drizzle-orm'
import { Hono } from 'hono'
import { settle } from '../../core/backup'
import { randomToken } from '../../core/crypto'
import { AppError } from '../../core/errors'
import { newOrder, reorder } from '../../core/order'
import { idOf, jsonBody, maxBody, smallBody } from '../../core/validate'
import { database, type Database } from '../../db/client'
import { projects, reviews } from '../../db/schema'
import type { AppEnv, Bindings } from '../../env'
import { isFrom, newReview, reviewChanges } from './rules'
import { saveBackup } from './store'

const notFound = () => new AppError(404, 'Cet avis n’existe plus.')
const newToken = () => randomToken().slice(0, 32)
const afterChange = (env: Bindings) => settle(saveBackup(env))

async function find(db: Database, id: number) {
  const [row] = await db.select().from(reviews).where(eq(reviews.id, id))
  if (!row) throw notFound()
  return row
}
async function checkProject(db: Database, id: number | null | undefined) {
  if (!id) return
  const [row] = await db.select({ id: projects.id }).from(projects).where(eq(projects.id, id))
  if (!row) throw new AppError(400, 'Ce projet n’existe plus.', 'projectId')
}

/* Les avis, côté espace privé (la session est vérifiée dans app.ts). */
export const adminReviews = new Hono<AppEnv>()
  .get('/', async (c) => c.json({ items: await database(c.env).select().from(reviews).orderBy(asc(reviews.position), asc(reviews.id)) }))
  .post('/', smallBody, jsonBody(newReview), async (c) => {
    const { invite, ...values } = c.req.valid('json')
    const db = database(c.env)
    await checkProject(db, values.projectId)
    const [first] = await db.select({ position: min(reviews.position) }).from(reviews)
    const now = new Date()
    const [item] = await db
      .insert(reviews)
      .values({ ...values, token: invite ? newToken() : null, position: (first?.position ?? 1) - 1, createdAt: now, updatedAt: now })
      .returning()
    return c.json({ item: item! }, 201)
  })
  .put('/order', maxBody(20), jsonBody(newOrder), async (c) => {
    await reorder(database(c.env), reviews, c.req.valid('json').ids)
    await afterChange(c.env)
    return c.json({ ok: true })
  })
  .patch('/:id', smallBody, jsonBody(reviewChanges), async (c) => {
    const changes = c.req.valid('json')
    const id = idOf(c.req.param('id'), notFound)
    const db = database(c.env)
    const before = await find(db, id)
    if (before.token && (changes.quote !== undefined || changes.rating !== undefined)) throw new AppError(409, 'Ces mots sont ceux du client : lui seul peut les changer, avec un nouveau lien.')
    await checkProject(db, changes.projectId)

    const after = { ...before, ...changes }
    if (after.status === 'publie' && !after.quote) throw before.token ? new AppError(400, 'Le client n’a pas encore répondu.') : new AppError(400, 'Écrivez l’avis avant de l’afficher.', 'quote')
    if (!isFrom(after.pull, after.quote)) throw new AppError(400, 'Le titre doit reprendre des mots de l’avis.', 'pull')

    const [item] = await db.update(reviews).set({ ...changes, updatedAt: new Date() }).where(eq(reviews.id, id)).returning()
    if (!item) throw notFound()
    await afterChange(c.env)
    return c.json({ item })
  })
  // Un nouveau lien : l'ancien ne s'ouvre plus, et le client peut répondre, ou corriger sa réponse.
  .post('/:id/link', async (c) => {
    const db = database(c.env)
    const before = await find(db, idOf(c.req.param('id'), notFound))
    if (!before.token) throw new AppError(409, 'Cet avis a été recopié à la main.')
    if (before.status === 'publie') throw new AppError(409, 'Masquez d’abord cet avis sur le site.')
    const [item] = await db.update(reviews).set({ token: newToken(), answeredAt: null, updatedAt: new Date() }).where(eq(reviews.id, before.id)).returning()
    if (!item) throw notFound()
    return c.json({ item })
  })
  .delete('/:id', async (c) => {
    const gone = await database(c.env).delete(reviews).where(eq(reviews.id, idOf(c.req.param('id'), notFound))).returning({ id: reviews.id })
    if (!gone.length) throw notFound()
    await afterChange(c.env)
    return c.json({ ok: true })
  })
