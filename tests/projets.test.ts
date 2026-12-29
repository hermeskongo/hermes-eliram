import { env } from 'cloudflare:workers'
import { beforeEach, expect, test, vi } from 'vitest'
import { app } from '../server/app'
import { slugOf } from '../server/modules/projects/rules'
import { site } from '../server/site'

const SITE = 'https://site.test'
const HTML = `<!doctype html><html><head><title>Accueil</title><meta name="description" content="Accueil"><link rel="canonical" href="https://hermes-eliram.pages.dev/">
<meta property="og:title" content="Accueil"><meta property="og:url" content="x"><meta property="og:image" content="https://hermes-eliram.pages.dev/og.jpg"><meta property="og:image:width" content="1200"></head><body><div id="root"></div></body></html>`
const bindings = { ...env, ASSETS: { fetch: async () => new Response(HTML) } } as unknown as typeof env
const broken = { ...bindings, DB: { prepare: () => { throw new Error('base en panne') } } } as unknown as typeof env

let cookie = ''
const call = (method: string, path: string, body?: unknown, use = cookie) =>
  app.request(
    `${SITE}/api${path}`,
    {
      method,
      headers: { Origin: SITE, Cookie: use, ...(body !== undefined && !(body instanceof Uint8Array) && { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body),
    },
    bindings
  )
const open = (path: string, { as = '', on = bindings, headers = {} }: { as?: string; on?: typeof env; headers?: Record<string, string> } = {}) => site.request(SITE + path, { headers: { Cookie: as, ...headers } }, on)
type Item = { id: number; slug: string; name: string; status: string; image: string; position: number; publishedAt: string | null; tags: string[] }
const create = async (name: string, changes?: object) => {
  const res = await call('POST', '/admin/projects', { name })
  expect(res.status).toBe(201)
  const { item } = await res.json<{ item: Item }>()
  return changes ? patch(item.id, changes) : item
}
const patch = async (id: number, changes: object) => {
  const res = await call('PATCH', `/admin/projects/${id}`, changes)
  expect(res.status, await res.clone().text()).toBe(200)
  return (await res.json<{ item: Item }>()).item
}
const refused = async (id: number, changes: object) => {
  const res = await call('PATCH', `/admin/projects/${id}`, changes)
  return { status: res.status, ...(await res.json<{ error: string; field?: string }>()) }
}
const live = { status: 'publie', pitch: 'Un résumé.' }
const publicNames = async () => (await (await call('GET', '/projects', undefined, '')).json<{ projects: { name: string }[] }>()).projects.map((p) => p.name)
const dataOf = (html: string) => JSON.parse(/<script type="application\/json" id="data">(.*?)<\/script>/s.exec(html)?.[1] ?? 'null')
const jpeg = (size = 100) => Uint8Array.from({ length: size }, (_, i) => [0xff, 0xd8, 0xff][i] ?? 1)
const upload = async () => (await (await call('POST', '/admin/images', jpeg())).json<{ src: string }>()).src
const stored = async () => (await env.IMAGES.list({ prefix: 'projets/' })).objects.map((o) => `/images/${o.key.slice(8)}`)

beforeEach(async () => {
  await env.DB.batch(['projects', 'sessions', 'limits'].map((t) => env.DB.prepare(`DELETE FROM ${t}`)))
  const all = (await env.IMAGES.list()).objects.map((o) => o.key)
  if (all.length) await env.IMAGES.delete(all)
  const res = await call('POST', '/session', { password: env.TEST_PASSWORD })
  cookie = res.headers.get('Set-Cookie')!.split(';')[0]!
})

test('sans connexion, on ne peut ni lire les brouillons ni rien changer', async () => {
  const { id } = await create('Secret', { pitch: 'Pas encore public' })
  for (const [method, path, body] of [
    ['GET', '/admin/projects'],
    ['GET', `/admin/projects/${id}`],
    ['POST', '/admin/projects', { name: 'x' }],
    ['PATCH', `/admin/projects/${id}`, { status: 'publie' }],
    ['PUT', '/admin/projects/order', { ids: [id] }],
    ['DELETE', `/admin/projects/${id}`],
    ['POST', '/admin/images', jpeg()],
  ] as const)
    expect((await call(method, path, body, '')).status, `${method} ${path}`).toBe(401)
  expect(await publicNames()).toEqual([])
  expect((await call('GET', '/projects/secret', undefined, '')).status).toBe(404)
  const res = await open('/projets/secret')
  expect(res.status).toBe(404)
  expect(await res.text()).not.toContain('Pas encore public')
  expect(await (await open('/')).text()).not.toContain('Secret')
})

test('un brouillon se voit en étant connecté, et ne se garde nulle part', async () => {
  await create('Secret')
  const res = await open('/projets/secret', { as: cookie })
  expect(res.status).toBe(200)
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
  expect(dataOf(await res.text())).toMatchObject({ draft: true, project: { name: 'Secret' } })
})

test('publier, puis retirer', async () => {
  const { id } = await create('Elgo')
  expect(await refused(id, { status: 'publie' })).toMatchObject({ status: 400, field: 'pitch' })
  await patch(id, live)
  expect(await publicNames()).toEqual(['Elgo'])
  expect(await refused(id, { pitch: ' ' }), 'un projet en ligne garde son résumé').toMatchObject({ status: 400, field: 'pitch' })
  await patch(id, { status: 'brouillon' })
  expect(await publicNames()).toEqual([])
  expect((await open('/projets/elgo')).status).toBe(404)
})

test('l’adresse : unique, lisible, et figée dès la première publication', async () => {
  expect(['Station météo IoT', 'Œuvre n°2 !', '日本', ' --a-- '].map(slugOf)).toEqual(['station-meteo-iot', 'oeuvre-n-2', 'projet', 'a'])
  expect(slugOf('a'.repeat(59) + ' b')).toBe('a'.repeat(59))
  const a = await create('Elgo')
  const b = await create('Elgo')
  expect([a.slug, b.slug, (await create('ELGO')).slug]).toEqual(['elgo', 'elgo-2', 'elgo-3'])
  expect(await refused(b.id, { slug: 'elgo' })).toMatchObject({ status: 409, field: 'slug' })
  for (const slug of ['', 'Elgo', 'a b', '../x', 'a--b', 'é']) expect((await refused(b.id, { slug })).status, slug).toBe(400)
  await patch(b.id, { slug: 'elgo-livraison' })
  await patch(b.id, live)
  await patch(b.id, { status: 'brouillon' })
  expect(await refused(b.id, { slug: 'autre' }), 'même retiré').toMatchObject({ status: 409, field: 'slug' })
  await patch(b.id, { name: 'Un autre nom', slug: 'elgo-livraison' })
})

test('l’ordre choisi est celui du site', async () => {
  const [a, b, c] = [await create('A', live), await create('B', live), await create('C', live)]
  expect(await publicNames(), 'le dernier créé passe en premier').toEqual(['C', 'B', 'A'])
  expect((await call('PUT', '/admin/projects/order', { ids: [b.id, a.id, c.id] })).status).toBe(200)
  expect(await publicNames()).toEqual(['B', 'A', 'C'])
  for (const ids of [[a.id, b.id], [a.id, a.id, b.id], [a.id, b.id, 9999], []]) expect((await call('PUT', '/admin/projects/order', { ids })).status).toBe(409)
  expect(await publicNames()).toEqual(['B', 'A', 'C'])
  await create('D', live)
  expect(await publicNames()).toEqual(['D', 'B', 'A', 'C'])
})

test('ce qui est écrit est vérifié', async () => {
  const { id } = await create('A')
  for (const [changes, field] of [
    [{ name: ' ' }, 'name'],
    [{ pitch: 'a'.repeat(301) }, 'pitch'],
    [{ links: [{ label: 'x', url: 'javascript:alert(1)' }] }, 'links.0.url'],
    [{ links: [{ label: 'x', url: 'javascript://a.fr/%0aalert(1)' }] }, 'links.0.url'],
    [{ links: [{ label: 'x', url: 'https://' }] }, 'links.0.url'],
    [{ links: [{ label: ' ', url: 'https://a.fr' }] }, 'links.0.label'],
    [{ image: 'https://ailleurs.test/x.jpg' }, 'image'],
    [{ image: '/images/../secours/projets.json' }, 'image'],
    [{ points: ['1', '2', '3', '4', '5', '6'] }, 'points'],
  ] as const)
    expect(await refused(id, changes), JSON.stringify(changes).slice(0, 60)).toMatchObject({ status: 400, field })
  for (const changes of [{}, { position: 1 }, { publishedAt: 1 }, { featured: 'oui' }, { tags: 'React' }]) expect((await refused(id, changes)).status).toBe(400)
  expect((await patch(id, { tags: [' React ', '', 'React', 'Vite'] })).tags).toEqual(['React', 'Vite'])
  for (const url of ['https://a.fr/x?y=1#z', 'http://a.fr', '#avis']) await patch(id, { links: [{ label: 'x', url }] })
  for (const target of [9999, 'abc']) expect((await call('PATCH', `/admin/projects/${target}`, { name: 'x' })).status).toBe(404)
})

test('la page d’un projet part avec ses données et son aperçu', async () => {
  await create('B', live)
  await create('Elgo « 100% » <b>', { ...live, slug: 'elgo', pitch: 'Dit "oui"\nà </script><script>alert(1)</script>', image: '/projects/elgo-cover.webp' })
  const res = await open('/projets/elgo', { headers: { 'If-None-Match': '"x"' } })
  expect(res.status).toBe(200)
  expect(res.headers.get('Content-Type')).toContain('text/html')
  const html = await res.text()
  // Entre guillemets, dans un attribut, une balise n'est que du texte.
  expect(html.replace(/"[^"]*"/g, '')).not.toContain('<script>alert')
  expect(html).toContain('<title>Elgo « 100% » &lt;b&gt; — Hermès Kongo</title>')
  expect(html).toContain('content="https://hermes-eliram.pages.dev/projects/elgo-cover.jpg"')
  expect(html).toContain('href="https://hermes-eliram.pages.dev/projets/elgo"')
  expect(html).toContain('Dit &quot;oui&quot; à')
  expect(html).not.toContain('og:image:width')
  const data = dataOf(html)
  expect(data).toMatchObject({ draft: false, project: { slug: 'elgo', pitch: 'Dit "oui"\nà </script><script>alert(1)</script>' }, next: { slug: 'b' } })
  for (const hidden of ['id', 'status', 'createdAt', 'publishedAt', 'position']) expect(data.project).not.toHaveProperty(hidden)

  const home = await (await open('/')).text()
  expect(dataOf(home).projects.map((p: { slug: string }) => p.slug)).toEqual(['elgo', 'b'])
  expect(home).toContain('<title>Accueil</title>')
  expect((await open('/projets/elgo/')).headers.get('Location')).toMatch(/\/projets\/elgo$/)
  expect((await open('/projets')).headers.get('Location')).toBe('/#work')
  const missing = await open('/projets/inconnu')
  expect(missing.status).toBe(404)
  expect(dataOf(await missing.text())).toEqual({ project: null })
})

test('base en panne : la dernière version connue reste en ligne', async () => {
  const { id } = await create('Elgo', live)
  const { id: hidden } = await create('Retiré', live)
  await patch(hidden, { status: 'brouillon' })
  await patch(id, { name: 'Elgo 2' })
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
  expect(dataOf(await (await open('/', { on: broken })).text()).projects.map((p: { name: string }) => p.name)).toEqual(['Elgo 2'])
  expect((await open('/projets/elgo', { on: broken })).status).toBe(200)

  await env.IMAGES.delete('secours/projets.json')
  const res = await open('/', { on: broken })
  expect(res.status, 'sans copie, l’accueil s’ouvre quand même').toBe(200)
  expect(await res.text()).not.toContain('id="data"')
  quiet.mockRestore()
})

test('images : envoyées, servies, puis effacées quand plus rien ne les utilise', async () => {
  const src = await upload()
  expect(src).toMatch(/^\/images\/[0-9a-f]{32}\.jpg$/)
  const res = await open(src)
  expect(res.headers.get('Content-Type')).toBe('image/jpeg')
  expect(res.headers.get('Cache-Control')).toContain('immutable')
  expect(new Uint8Array(await res.arrayBuffer())).toEqual(jpeg())
  for (const path of ['/images/x.jpg', `/images/${'0'.repeat(32)}.jpg`, '/images/..%2Fsecours%2Fprojets.json']) expect((await open(path)).status, path).toBe(404)
  expect((await call('POST', '/admin/images', new TextEncoder().encode('<svg onload=alert(1)>'))).status).toBe(415)
  expect((await call('POST', '/admin/images', jpeg(4096 * 1024 + 1))).status).toBe(413)

  const [cover, shot, unused] = [src, await upload(), await upload()]
  const { id } = await create('A', { image: cover, shots: [{ src: shot, w: 10, h: 10, alt: '' }] })
  expect(await stored(), 'du jour : gardées').toHaveLength(3)
  vi.useFakeTimers({ now: Date.now() + 2 * 864e5, toFake: ['Date'] })
  try {
    await patch(id, { name: 'A2' })
    expect((await stored()).sort()).toEqual([cover, shot].sort())
    expect(await stored()).not.toContain(unused)
    await patch(id, { image: '' })
    expect(await stored()).toEqual([shot])
    expect((await call('DELETE', `/admin/projects/${id}`)).status).toBe(200)
    expect(await stored()).toEqual([])
  } finally {
    vi.useRealTimers()
  }
  expect((await call('DELETE', `/admin/projects/${id}`)).status).toBe(404)
})
