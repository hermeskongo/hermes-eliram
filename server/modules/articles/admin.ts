import { desc, eq, sql } from 'drizzle-orm'
import { Hono } from 'hono'
import { settle } from '../../core/backup'
import { AppError } from '../../core/errors'
import { freeSlug } from '../../core/slug'
import { idOf, jsonBody, maxBody } from '../../core/validate'
import { database, type Database } from '../../db/client'
import { articles, type ArticleContent } from '../../db/schema'
import type { AppEnv, Bindings } from '../../env'
import { sweepFiles } from '../files/store'
import { articleForm, newArticle } from './rules'
import { saveBackup } from './store'
import { minutesOf } from './text'

type Row = typeof articles.$inferSelect
const notFound = () => new AppError(404, 'Cet article n’existe plus.')
const afterChange = (env: Bindings) => settle(saveBackup(env), sweepFiles(env))

const liveOf = ({ title, summary, topic, cover, body }: Row): ArticleContent => ({ title, summary, topic, cover, body })
const same = (a: ArticleContent, b: ArticleContent) => JSON.stringify(a) === JSON.stringify(b)

/* Ce que montre une fiche. `live` : la version publiée, même retirée du site. */
const sheet = (row: Row) => ({ id: row.id, slug: row.slug, online: row.online, publishedAt: row.publishedAt, live: row.publishedAt && liveOf(row), draft: row.draft })

async function find(db: Database, raw: string): Promise<Row> {
  const [row] = await db.select().from(articles).where(eq(articles.id, idOf(raw, notFound)))
  if (!row) throw notFound()
  return row
}

/* L'adresse choisie : libre, et jamais changée après une publication. */
async function checkSlug(db: Database, row: Row, slug: string): Promise<void> {
  if (slug === row.slug) return
  if (row.publishedAt) throw new AppError(409, 'Cette adresse a déjà été publiée : la changer casserait les liens envoyés.', 'slug')
  const [other] = await db.select({ id: articles.id }).from(articles).where(eq(articles.slug, slug))
  if (other) throw new AppError(409, 'Un autre article utilise déjà cette adresse.', 'slug')
}

async function update(db: Database, id: number, changes: Partial<Row>) {
  const [row] = await db.update(articles).set({ ...changes, updatedAt: new Date() }).where(eq(articles.id, id)).returning()
  if (!row) throw notFound()
  return sheet(row)
}

const form = [maxBody(300, 'Cet article est trop long.'), jsonBody(articleForm)] as const

export const adminArticles = new Hono<AppEnv>()
  // La liste, sans les textes. Le titre est celui du brouillon s'il y en a un.
  .get('/', async (c) => {
    const items = await database(c.env)
      .select({
        id: articles.id,
        title: sql<string>`coalesce(json_extract(${articles.draft}, '$.title'), ${articles.title})`,
        cover: sql<string>`coalesce(json_extract(${articles.draft}, '$.cover'), ${articles.cover})`,
        online: articles.online,
        publishedAt: articles.publishedAt,
        pending: sql<number>`${articles.draft} IS NOT NULL`.mapWith(Boolean),
      })
      .from(articles)
      .orderBy(desc(sql`coalesce(${articles.publishedAt}, ${articles.createdAt})`), desc(articles.id))
    return c.json({ items })
  })
  .post('/', maxBody(4), jsonBody(newArticle), async (c) => {
    const { title } = c.req.valid('json')
    const db = database(c.env)
    const now = new Date()
    const draft: ArticleContent = { title, summary: '', topic: 'conseils', cover: '', body: '' }
    const [row] = await db.insert(articles).values({ slug: await freeSlug(db, articles, title, 'article'), draft, createdAt: now, updatedAt: now }).returning()
    return c.json({ item: sheet(row!) }, 201)
  })
  .get('/:id', async (c) => c.json({ item: sheet(await find(database(c.env), c.req.param('id'))) }))
  .put('/:id/draft', ...form, async (c) => {
    const { slug, content } = c.req.valid('json')
    const db = database(c.env)
    const row = await find(db, c.req.param('id'))
    await checkSlug(db, row, slug)
    return c.json({ item: await update(db, row.id, { slug, draft: row.publishedAt && same(content, liveOf(row)) ? null : content }) })
  })
  .delete('/:id/draft', async (c) => {
    const db = database(c.env)
    const row = await find(db, c.req.param('id'))
    if (!row.publishedAt) throw new AppError(409, 'Cet article n’a jamais été publié : supprimez-le plutôt.')
    const item = await update(db, row.id, { draft: null })
    await settle(sweepFiles(c.env))
    return c.json({ item })
  })
  .post('/:id/publish', ...form, async (c) => {
    const { slug, content } = c.req.valid('json')
    const db = database(c.env)
    const row = await find(db, c.req.param('id'))
    await checkSlug(db, row, slug)
    if (!content.summary) throw new AppError(400, 'Écrivez le résumé avant de publier.', 'summary')
    if (!content.body) throw new AppError(400, 'Écrivez le texte avant de publier.', 'body')
    const item = await update(db, row.id, { slug, ...content, minutes: minutesOf(content.body), online: true, publishedAt: row.publishedAt ?? new Date(), draft: null })
    await afterChange(c.env)
    return c.json({ item })
  })
  // Retirer du site. Remettre en ligne, c'est publier de nouveau.
  .post('/:id/hide', async (c) => {
    const db = database(c.env)
    const item = await update(db, (await find(db, c.req.param('id'))).id, { online: false })
    await afterChange(c.env)
    return c.json({ item })
  })
  .delete('/:id', async (c) => {
    const gone = await database(c.env).delete(articles).where(eq(articles.id, idOf(c.req.param('id'), notFound))).returning({ id: articles.id })
    if (!gone.length) throw notFound()
    await afterChange(c.env)
    return c.json({ ok: true })
  })
