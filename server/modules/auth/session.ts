import { and, eq, gt, lt } from 'drizzle-orm'
import type { Context, MiddlewareHandler } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { randomToken, sign } from '../../core/crypto'
import { AppError } from '../../core/errors'
import { database } from '../../db/client'
import { sessions } from '../../db/schema'
import type { AppEnv } from '../../env'

/*
  Une session = un jeton au hasard, dans un cookie que JavaScript ne peut pas
  lire. La base n'en garde que l'empreinte, et le mot de passe entre dans cette
  empreinte : le changer déconnecte aussitôt tous les appareils.
*/
const DAYS = 30

// En ligne, le préfixe __Host- interdit à tout autre site de poser ce cookie. En
// local (http), Safari refuse les cookies « Secure » : on s'en passe.
const cookieFor = (c: Context<AppEnv>) => {
  const secure = new URL(c.req.url).protocol === 'https:'
  return { name: secure ? '__Host-admin' : 'admin', options: { path: '/', httpOnly: true, sameSite: 'Strict', secure } as const }
}

const fingerprint = (c: Context<AppEnv>, token: string) => sign(c.env.APP_SECRET, `session|${c.env.ADMIN_PASSWORD_HASH}|${token}`)

export async function openSession(c: Context<AppEnv>): Promise<void> {
  const token = randomToken()
  const now = Date.now()
  const db = database(c.env)
  await db.batch([
    db.delete(sessions).where(lt(sessions.expiresAt, new Date(now))),
    db.insert(sessions).values({ tokenHash: await fingerprint(c, token), expiresAt: new Date(now + DAYS * 864e5) }),
  ])
  const { name, options } = cookieFor(c)
  setCookie(c, name, token, { ...options, maxAge: DAYS * 86400 })
}

export async function hasSession(c: Context<AppEnv>): Promise<boolean> {
  const token = getCookie(c, cookieFor(c).name)
  if (!token) return false
  const found = await database(c.env)
    .select({ tokenHash: sessions.tokenHash })
    .from(sessions)
    .where(and(eq(sessions.tokenHash, await fingerprint(c, token)), gt(sessions.expiresAt, new Date())))
    .limit(1)
  return found.length > 0
}

export async function closeSession(c: Context<AppEnv>): Promise<void> {
  const { name, options } = cookieFor(c)
  const token = getCookie(c, name)
  if (token) await database(c.env).delete(sessions).where(eq(sessions.tokenHash, await fingerprint(c, token)))
  deleteCookie(c, name, options)
}

/* Le verrou de l'espace privé. */
export const requireSession: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!(await hasSession(c))) throw new AppError(401, 'Connectez-vous pour continuer.')
  await next()
}
