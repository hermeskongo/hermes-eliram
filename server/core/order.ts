import { eq } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../db/client'
import type { projects, reviews } from '../db/schema'
import { AppError } from './errors'

/* Une liste rangée à la main (projets, avis) : l'ordre des identifiants devient celui du site. */
export const newOrder = z.object({ ids: z.array(z.number().int().positive()).max(500) })

export async function reorder(db: Database, table: typeof projects | typeof reviews, ids: number[]): Promise<void> {
  const known = await db.select({ id: table.id }).from(table)
  const same = ids.length === known.length && new Set(ids).size === ids.length && known.every(({ id }) => ids.includes(id))
  if (!same) throw new AppError(409, 'La liste a changé entre-temps. Rechargez la page.')
  const [head, ...rest] = ids.map((id, i) => db.update(table).set({ position: i + 1 }).where(eq(table.id, id)))
  if (head) await db.batch([head, ...rest])
}
