import { asc, eq, like, min, or } from 'drizzle-orm'
import { Hono } from 'hono'
import { AppError } from '../../core/errors'
import { idOf, jsonBody, maxBody } from '../../core/validate'
import { database, type Database } from '../../db/client'
import { projects } from '../../db/schema'
import type { AppEnv, Bindings } from '../../env'
import { storeImage, sweepImages } from './images'
import { newProject, projectChanges, projectOrder, slugOf } from './rules'
import { saveBackup } from './store'

const notFound = () => new AppError(404, 'Ce projet n’existe plus.')

/* Après chaque changement. Le changement est déjà enregistré : un souci ici se lit
   dans le journal, il ne doit pas faire croire que l'enregistrement a échoué. */
async function afterChange(env: Bindings): Promise<void> {
  for (const result of await Promise.allSettled([saveBackup(env), sweepImages(env)])) if (result.status === 'rejected') console.error(result.reason)
}

/* « mon-projet », ou « mon-projet-2 » si l'adresse est prise. */
async function freeSlug(db: Database, name: string): Promise<string> {
  const base = slugOf(name)
  const rows = await db.select({ slug: projects.slug }).from(projects).where(or(eq(projects.slug, base), like(projects.slug, `${base}-%`)))
  const taken = new Set(rows.map((r) => r.slug))
  let slug = base
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`
  return slug
}

/* Les projets, côté espace privé (la session est vérifiée dans app.ts). */
export const adminProjects = new Hono<AppEnv>()
  .get('/', async (c) => c.json({ items: await database(c.env).select().from(projects).orderBy(asc(projects.position), asc(projects.id)) }))
  .post('/', maxBody(4), jsonBody(newProject), async (c) => {
    const { name } = c.req.valid('json')
    const db = database(c.env)
    const [first] = await db.select({ position: min(projects.position) }).from(projects)
    const now = new Date()
    const [item] = await db
      .insert(projects)
      .values({ name, slug: await freeSlug(db, name), position: (first?.position ?? 1) - 1, createdAt: now, updatedAt: now })
      .returning()
    return c.json({ item: item! }, 201)
  })
  .put('/order', maxBody(20), jsonBody(projectOrder), async (c) => {
    const { ids } = c.req.valid('json')
    const db = database(c.env)
    const known = await db.select({ id: projects.id }).from(projects)
    const same = ids.length === known.length && new Set(ids).size === ids.length && known.every(({ id }) => ids.includes(id))
    if (!same) throw new AppError(409, 'La liste a changé entre-temps. Rechargez la page.')
    const [head, ...rest] = ids.map((id, i) => db.update(projects).set({ position: i + 1 }).where(eq(projects.id, id)))
    if (head) await db.batch([head, ...rest])
    await afterChange(c.env)
    return c.json({ ok: true })
  })
  .get('/:id', async (c) => {
    const [item] = await database(c.env).select().from(projects).where(eq(projects.id, idOf(c.req.param('id'), notFound)))
    if (!item) throw notFound()
    return c.json({ item })
  })
  .patch('/:id', maxBody(100, 'Ce projet est trop long.'), jsonBody(projectChanges), async (c) => {
    const changes = c.req.valid('json')
    const id = idOf(c.req.param('id'), notFound)
    const db = database(c.env)
    const [before] = await db.select().from(projects).where(eq(projects.id, id))
    if (!before) throw notFound()

    if (changes.slug !== undefined && changes.slug !== before.slug) {
      if (before.publishedAt) throw new AppError(409, 'Cette adresse a déjà été publiée : la changer casserait les liens envoyés.', 'slug')
      const [other] = await db.select({ id: projects.id }).from(projects).where(eq(projects.slug, changes.slug))
      if (other) throw new AppError(409, 'Un autre projet utilise déjà cette adresse.', 'slug')
    }
    const after = { ...before, ...changes }
    if (after.status === 'publie' && !after.pitch) throw new AppError(400, 'Écrivez le résumé avant de publier.', 'pitch')

    const now = new Date()
    const publishedAt = before.publishedAt ?? (after.status === 'publie' ? now : null)
    const [item] = await db.update(projects).set({ ...changes, publishedAt, updatedAt: now }).where(eq(projects.id, id)).returning()
    if (!item) throw notFound()
    await afterChange(c.env)
    return c.json({ item })
  })
  .delete('/:id', async (c) => {
    const gone = await database(c.env).delete(projects).where(eq(projects.id, idOf(c.req.param('id'), notFound))).returning({ id: projects.id })
    if (!gone.length) throw notFound()
    await afterChange(c.env)
    return c.json({ ok: true })
  })

export const adminImages = new Hono<AppEnv>().post('/', maxBody(4096, 'Cette image est trop lourde.'), async (c) => c.json({ src: await storeImage(c.env, await c.req.arrayBuffer()) }, 201))
