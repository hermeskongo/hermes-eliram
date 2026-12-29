import { env } from 'cloudflare:workers'
import { beforeEach, expect, test, vi } from 'vitest'
import { app } from '../server/app'
import { hashPassword } from '../server/core/crypto'

const SITE = 'https://site.test'
type Options = { cookie?: string; ip?: string; origin?: string; site?: string; bindings?: typeof env }
let visitors = 0
const call = (method: string, path: string, body?: unknown, { cookie, ip = `10.2.0.${++visitors}`, site = SITE, origin = site, bindings = env }: Options = {}) =>
  app.request(
    site + path,
    {
      method,
      headers: { Origin: origin, 'CF-Connecting-IP': ip, ...(body !== undefined && { 'Content-Type': 'application/json' }), ...(cookie && { Cookie: cookie }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    bindings
  )
const login = async (options?: Options) => {
  const res = await call('POST', '/api/session', { password: env.TEST_PASSWORD }, options)
  expect(res.status).toBe(200)
  return res.headers.get('Set-Cookie')!.split(';')[0]!
}
const connected = async (cookie: string) => (await (await call('GET', '/api/session', undefined, { cookie })).json<{ connected: boolean }>()).connected
const add = async (over: Record<string, string> = {}) => {
  const r = { name: 'Awa', company: '', contact: 'awa@exemple.com', type: 'Autre', message: '', status: 'nouvelle', ...over }
  const row = await env.DB.prepare('INSERT INTO requests (created_at, updated_at, name, company, contact, type, message, status) VALUES (1, 1, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(r.name, r.company, r.contact, r.type, r.message, r.status)
    .first<{ id: number }>()
  return row!.id
}
type List = { items: { id: number; name: string; status: string; notes: string }[]; more: boolean; counts: Record<string, number> }
const list = async (cookie: string, search = '') => {
  const res = await call('GET', `/api/admin/requests${search}`, undefined, { cookie })
  expect(res.status).toBe(200)
  return res.json<List>()
}

beforeEach(async () => {
  await env.DB.batch(['requests', 'sessions', 'limits'].map((t) => env.DB.prepare(`DELETE FROM ${t}`)))
})

test('sans connexion, rien de l’espace privé ne répond', async () => {
  const id = await add()
  for (const cookie of [undefined, '__Host-admin=', `__Host-admin=${'0'.repeat(64)}`, "__Host-admin=' OR 1=1--"]) {
    for (const [method, path, body] of [
      ['GET', '/api/admin/requests'],
      ['GET', `/api/admin/requests/${id}`],
      ['PATCH', `/api/admin/requests/${id}`, { status: 'perdue' }],
      ['DELETE', `/api/admin/requests/${id}`],
      ['GET', '/api/admin/une-future-brique'],
    ] as const) {
      const res = await call(method, path, body, { cookie })
      expect(res.status, `${method} ${path}`).toBe(401)
      expect(await res.json()).toEqual({ error: 'Connectez-vous pour continuer.' })
    }
  }
  expect(await env.DB.prepare('SELECT status FROM requests').first()).toEqual({ status: 'nouvelle' })
})

test('connexion : cookie protégé, jeton jamais en clair, déconnexion réelle', async () => {
  const res = await call('POST', '/api/session', { password: env.TEST_PASSWORD })
  const header = res.headers.get('Set-Cookie')!
  expect(header).toMatch(/^__Host-admin=[0-9a-f]{64};/)
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) expect(header).toContain(part)
  const cookie = header.split(';')[0]!
  expect(await connected(cookie)).toBe(true)
  const { results } = await env.DB.prepare('SELECT * FROM sessions').all()
  expect(JSON.stringify(results)).not.toContain(cookie.split('=')[1])

  expect((await call('DELETE', '/api/session', undefined, { cookie })).status).toBe(200)
  expect((await call('GET', '/api/admin/requests', undefined, { cookie })).status, 'l’ancien cookie ne vaut plus rien').toBe(401)
})

test('en local (http), le cookie marche aussi sur Safari', async () => {
  const res = await call('POST', '/api/session', { password: env.TEST_PASSWORD }, { site: 'http://localhost:5173' })
  expect(res.headers.get('Set-Cookie')).toMatch(/^admin=/)
  expect(res.headers.get('Set-Cookie')).not.toContain('Secure')
})

test('un mauvais mot de passe n’ouvre rien', async () => {
  for (const password of ['', 'faux', env.TEST_PASSWORD.toUpperCase(), `${env.TEST_PASSWORD} `, 'x'.repeat(300)]) {
    const res = await call('POST', '/api/session', { password })
    expect(res.status).toBe(401)
    expect(res.headers.get('Set-Cookie')).toBeNull()
  }
  for (const body of [{}, { password: null }, { password: { a: 1 } }]) expect((await call('POST', '/api/session', body)).status).toBe(400)
  expect((await env.DB.prepare('SELECT * FROM sessions').all()).results).toHaveLength(0)
})

test('huit essais par quart d’heure, puis même le bon mot de passe attend', async () => {
  const ip = '10.8.8.8'
  const tries = await Promise.all(Array.from({ length: 12 }, async () => (await call('POST', '/api/session', { password: 'faux' }, { ip })).status))
  expect(tries.filter((s) => s === 401)).toHaveLength(8)
  expect(tries.filter((s) => s === 429)).toHaveLength(4)
  expect((await call('POST', '/api/session', { password: env.TEST_PASSWORD }, { ip })).status).toBe(429)
  await login()
})

test('se connecter remet les essais à zéro', async () => {
  const ip = '10.8.8.9'
  for (let round = 0; round < 3; round++) {
    for (let i = 0; i < 6; i++) await call('POST', '/api/session', { password: 'faux' }, { ip })
    await login({ ip })
  }
})

test('la session expire, et changer de mot de passe déconnecte tout le monde', async () => {
  const cookie = await login()
  const changed = { ...env, ADMIN_PASSWORD_HASH: await hashPassword('un autre mot de passe') }
  expect((await call('GET', '/api/admin/requests', undefined, { cookie, bindings: changed })).status).toBe(401)
  expect(await connected(cookie)).toBe(true)
  vi.useFakeTimers({ now: Date.now() + 31 * 864e5, toFake: ['Date'] })
  try {
    expect(await connected(cookie)).toBe(false)
  } finally {
    vi.useRealTimers()
  }
})

test('un autre site ne peut pas agir avec ma session', async () => {
  const cookie = await login()
  const id = await add()
  expect((await call('DELETE', `/api/admin/requests/${id}`, undefined, { cookie, origin: 'https://mechant.test' })).status).toBe(403)
  expect((await call('PATCH', `/api/admin/requests/${id}`, { status: 'perdue' }, { cookie, origin: 'null' })).status).toBe(403)
  expect((await list(cookie)).items[0]).toMatchObject({ id, status: 'nouvelle' })
})

test('suivre une demande : statut, notes, suppression', async () => {
  const cookie = await login()
  const id = await add()
  const other = await add({ name: 'Autre' })
  const patch = (body: unknown, target: number | string = id) => call('PATCH', `/api/admin/requests/${target}`, body, { cookie })

  expect(await (await patch({ status: 'en_cours' })).json()).toMatchObject({ item: { id, status: 'en_cours', notes: '' } })
  expect(await (await patch({ notes: 'Rappeler lundi' })).json()).toMatchObject({ item: { status: 'en_cours', notes: 'Rappeler lundi' } })
  expect(await (await patch({ notes: '' })).json(), 'effacer ses notes').toMatchObject({ item: { status: 'en_cours', notes: '' } })
  expect(await (await call('GET', `/api/admin/requests/${other}`, undefined, { cookie })).json(), 'les autres ne bougent pas').toMatchObject({ item: { status: 'nouvelle', notes: '' } })

  for (const body of [{ status: 'n’importe' }, {}, { name: 'x' }, { notes: 'a'.repeat(4001) }]) expect((await patch(body)).status).toBe(400)
  for (const target of [999999, 'abc', '1e3']) expect((await patch({ notes: 'x' }, target)).status).toBe(404)

  expect((await call('DELETE', `/api/admin/requests/${id}`, undefined, { cookie })).status).toBe(200)
  expect((await call('DELETE', `/api/admin/requests/${id}`, undefined, { cookie })).status).toBe(404)
  expect((await list(cookie)).items.map((i) => i.id)).toEqual([other])
})

test('filtrer et chercher', async () => {
  const cookie = await login()
  await add({ name: 'Awa', message: '100% sur_mesure' })
  await add({ name: 'Ben', company: 'Atelier Bois', status: 'gagnee' })
  await add({ name: 'Chloé', contact: '+226 70 00 00 00', status: 'gagnee' })
  const names = async (search: string) => (await list(cookie, search)).items.map((i) => i.name)
  expect(await names('')).toEqual(['Chloé', 'Ben', 'Awa'])
  expect(await names('?status=gagnee')).toEqual(['Chloé', 'Ben'])
  expect(await names('?status=gagnee&q=atelier')).toEqual(['Ben'])
  expect(await names('?q=70 00')).toEqual(['Chloé'])
  expect(await names(`?q=${encodeURIComponent('%')}`)).toEqual(['Awa'])
  expect(await names(`?q=${encodeURIComponent('_')}`)).toEqual(['Awa'])
  expect(await names(`?q=${encodeURIComponent('\\')}`)).toEqual([])
  expect((await list(cookie, '?status=gagnee')).counts, 'les totaux ignorent le filtre').toEqual({ nouvelle: 1, en_cours: 0, gagnee: 2, perdue: 0 })
  expect((await call('GET', '/api/admin/requests?status=x', undefined, { cookie })).status).toBe(400)
})

test('la liste se lit page par page, sans doublon ni oubli', async () => {
  const cookie = await login()
  await env.DB.prepare(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 120) INSERT INTO requests (created_at, updated_at, name, contact, type) SELECT i, i, 'P', 'a@b.fr', 'Autre' FROM n`).run()
  const seen: number[] = []
  const sizes: number[] = []
  for (let more = true; more; ) {
    const page = await list(cookie, seen.length ? `?before=${seen.at(-1)}` : '')
    seen.push(...page.items.map((i) => i.id))
    sizes.push(page.items.length)
    more = page.more
  }
  expect(sizes).toEqual([50, 50, 20])
  expect(new Set(seen).size).toBe(120)
})
