import { eq, lt, sql } from 'drizzle-orm'
import type { Context } from 'hono'
import { database } from '../db/client'
import { limits } from '../db/schema'
import type { AppEnv } from '../env'
import { sign } from './crypto'
import { AppError } from './errors'

/* Une connexion IPv6 change d'adresse à volonté dans son bloc /64 : on compte le bloc. */
export function network(ip: string): string {
  if (!ip.includes(':')) return ip
  const [head = '', tail = ''] = ip.split('::')
  const start = head ? head.split(':') : []
  const end = tail ? tail.split(':') : []
  const missing = ip.includes('::') ? Math.max(0, 8 - start.length - end.length) : 0
  return [...start, ...Array<string>(missing).fill('0'), ...end]
    .slice(0, 4)
    .map((part) => (parseInt(part, 16) || 0).toString(16))
    .join(':')
}

type Rule = { name: string; max: number; seconds: number; message: string }

/*
  Compte un essai pour ce visiteur et refuse au-delà de `max` par période.
  L'ajout et la lecture sont une seule instruction : des envois simultanés sont
  tous comptés. La base ne garde qu'une empreinte, jamais l'adresse IP.
  Rend de quoi remettre ce compteur à zéro.
*/
export async function limit(c: Context<AppEnv>, { name, max, seconds, message }: Rule): Promise<() => Promise<void>> {
  const db = database(c.env)
  const now = Date.now()
  const slot = Math.floor(now / (seconds * 1000))
  const visitor = network(c.req.header('CF-Connecting-IP') ?? 'local')
  const key = await sign(c.env.APP_SECRET, `limit|${name}|${slot}|${visitor}`)

  const [row] = await db
    .insert(limits)
    .values({ key, count: 1, expiresAt: new Date((slot + 1) * seconds * 1000) })
    .onConflictDoUpdate({ target: limits.key, set: { count: sql`${limits.count} + 1` } })
    .returning({ count: limits.count })

  const count = row?.count ?? Infinity
  if (count === 1) await db.delete(limits).where(lt(limits.expiresAt, new Date(now))) // ménage au passage
  if (count > max) throw new AppError(429, message)
  return async () => {
    await db.delete(limits).where(eq(limits.key, key))
  }
}
