import { and, count, desc, eq, lt, or, sql } from 'drizzle-orm'
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core'
import { Hono } from 'hono'
import { AppError } from '../../core/errors'
import { jsonBody, query, smallBody } from '../../core/validate'
import { database } from '../../db/client'
import { REQUEST_STATUSES, requests } from '../../db/schema'
import type { AppEnv } from '../../env'
import { requestChanges, requestFilters } from './rules'

const PAGE = 50

const notFound = () => new AppError(404, 'Cette demande n’existe plus.')
const idOf = (raw: string) => {
  if (!/^\d{1,15}$/.test(raw)) throw notFound()
  return Number(raw)
}

// « % » et « _ » se cherchent comme de simples caractères.
const contains = (column: SQLiteColumn, text: string) => sql`${column} LIKE ${`%${text.replace(/[\\%_]/g, '\\$&')}%`} ESCAPE '\\'`

/* Les demandes, côté espace privé (la session est vérifiée dans app.ts). */
export const adminRequests = new Hono<AppEnv>()
  .get('/', query(requestFilters), async (c) => {
    const { status, q, before } = c.req.valid('query')
    const db = database(c.env)
    const where = and(
      status && eq(requests.status, status),
      before ? lt(requests.id, before) : undefined,
      q ? or(...[requests.name, requests.company, requests.contact, requests.type, requests.message, requests.notes].map((column) => contains(column, q))) : undefined
    )
    const [found, totals] = await db.batch([
      db.select().from(requests).where(where).orderBy(desc(requests.id)).limit(PAGE + 1),
      db.select({ status: requests.status, n: count() }).from(requests).groupBy(requests.status),
    ])
    const counts = Object.fromEntries(REQUEST_STATUSES.map((s) => [s, totals.find((t) => t.status === s)?.n ?? 0])) as Record<(typeof REQUEST_STATUSES)[number], number>
    return c.json({ items: found.slice(0, PAGE), more: found.length > PAGE, counts })
  })
  .get('/:id', async (c) => {
    const [item] = await database(c.env).select().from(requests).where(eq(requests.id, idOf(c.req.param('id'))))
    if (!item) throw notFound()
    return c.json({ item })
  })
  .patch('/:id', smallBody, jsonBody(requestChanges), async (c) => {
    const [item] = await database(c.env)
      .update(requests)
      .set({ ...c.req.valid('json'), updatedAt: new Date() })
      .where(eq(requests.id, idOf(c.req.param('id'))))
      .returning()
    if (!item) throw notFound()
    return c.json({ item })
  })
  .delete('/:id', async (c) => {
    const gone = await database(c.env).delete(requests).where(eq(requests.id, idOf(c.req.param('id')))).returning({ id: requests.id })
    if (!gone.length) throw notFound()
    return c.json({ ok: true })
  })
