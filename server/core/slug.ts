import { eq, like, or } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../db/client'
import type { articles, projects } from '../db/schema'
import { line } from './text'

/* La fin d'une adresse : /projets/mon-projet, /articles/mon-article. */
const MAX = 60
export const slug = line(MAX).pipe(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'L’adresse s’écrit en minuscules, sans accent ni espace : comme-ceci.'))

/* « Station météo IoT » → « station-meteo-iot » */
export const slugOf = (name: string, fallback: string): string =>
  name
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, MAX)
    .replace(/^-+|-+$/g, '') || fallback

/* « mon-projet », ou « mon-projet-2 » si l'adresse est prise. */
export async function freeSlug(db: Database, table: typeof projects | typeof articles, name: string, fallback: string): Promise<string> {
  const base = slugOf(name, fallback)
  const rows = await db.select({ slug: table.slug }).from(table).where(or(eq(table.slug, base), like(table.slug, `${base}-%`)))
  const taken = new Set(rows.map((r) => r.slug))
  let free = base
  for (let n = 2; taken.has(free); n++) free = `${base}-${n}`
  return free
}
