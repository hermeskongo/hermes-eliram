import { env } from 'cloudflare:workers'
import { beforeEach, expect, test, vi } from 'vitest'
import { isFrom } from '../server/modules/reviews/rules'
import { broken, call, cookie, dataOf, open, reset } from './tools'

type Item = { id: number; status: string; token: string | null; answeredAt: string | null; quote: string; pull: string; rating: number; author: string; projectId: number | null }
const create = async (values: object) => {
  const res = await call('POST', '/admin/reviews', { invite: false, ...values })
  expect(res.status, await res.clone().text()).toBe(201)
  return (await res.json<{ item: Item }>()).item
}
const invite = (values: object = {}) => create({ author: 'Alice', invite: true, ...values }) as Promise<Item & { token: string }>
const send = async (method: string, path: string, body?: object, as?: string) => {
  const res = await call(method, path, body, as)
  return { status: res.status, ...(await res.json<{ item: Item; error?: string; field?: string }>()) }
}
const patch = (id: number, changes: object) => send('PATCH', `/admin/reviews/${id}`, changes)
const reply = (token: string, body: object = { quote: 'Du bon travail.', author: 'Alice' }) => send('POST', `/reviews/invitation/${token}`, body, '')
const publicReviews = async () => (await (await call('GET', '/reviews', undefined, '')).json<{ reviews: { author: string; quote: string; project: unknown }[] }>()).reviews
const names = async () => (await publicReviews()).map((r) => r.author)
const project = async (name: string) => {
  const { id } = (await send('POST', '/admin/projects', { name })).item
  await call('PATCH', `/admin/projects/${id}`, { status: 'publie', pitch: 'Un résumé.' })
  return id
}

beforeEach(reset)

test('sans connexion, on ne peut ni lire les brouillons ni rien changer', async () => {
  const { id, token } = await invite()
  await reply(token)
  for (const [method, path, body] of [
    ['GET', '/admin/reviews'],
    ['POST', '/admin/reviews', { author: 'x', invite: false }],
    ['PATCH', `/admin/reviews/${id}`, { status: 'publie' }],
    ['PUT', '/admin/reviews/order', { ids: [id] }],
    ['POST', `/admin/reviews/${id}/link`],
    ['DELETE', `/admin/reviews/${id}`],
  ] as const)
    expect((await call(method, path, body, '')).status, `${method} ${path}`).toBe(401)
  expect(await names(), 'la réponse d’un client attend votre accord').toEqual([])
})

test('un avis recopié : écrit, affiché, masqué', async () => {
  const { id, token } = await create({ author: 'Gatien', lang: 'en' })
  expect(token).toBeNull()
  expect(await patch(id, { status: 'publie' })).toMatchObject({ status: 400, field: 'quote' })
  expect((await patch(id, { quote: 'Great work.', rating: 5, status: 'publie' })).status).toBe(200)
  expect(await names()).toEqual(['Gatien'])
  expect(await patch(id, { quote: ' ' }), 'un avis affiché garde son texte').toMatchObject({ status: 400, field: 'quote' })
  await patch(id, { status: 'brouillon' })
  expect(await names()).toEqual([])
  await patch(id, { status: 'publie' })
  expect(await names()).toEqual(['Gatien'])
  expect((await call('POST', `/admin/reviews/${id}/link`)).status).toBe(409)
})

test('le lien d’un client : à lui seul, une seule fois', async () => {
  const projectId = await project('Apicore')
  const a = await invite({ projectId })
  const b = await invite({ author: 'Bruno' })
  expect(a.token).toMatch(/^[0-9a-f]{32}$/)
  expect(a.token).not.toBe(b.token)
  expect(dataOf(await (await open(`/avis/${a.token}`)).text())).toEqual({ invitation: { done: false, lang: 'fr', author: 'Alice', company: '', quote: '', rating: 0, project: 'Apicore' }, profile: expect.any(Object), sections: expect.any(Object) })
  expect(await patch(a.id, { status: 'publie' }), 'rien à afficher avant la réponse').toMatchObject({ status: 400 })

  expect(await reply(a.token, { quote: ' ', author: 'Alice' })).toMatchObject({ status: 400, field: 'quote' })
  expect(await reply(a.token, { quote: 'Oui', author: '' })).toMatchObject({ status: 400, field: 'author' })
  for (const rating of [6, -1, 4.5, '5']) expect((await reply(a.token, { quote: 'Oui', author: 'A', rating })).status, String(rating)).toBe(400)

  // Le client ne choisit que ses mots : ni l'état, ni la place, ni le projet.
  expect((await reply(a.token, { quote: 'Très bien.', rating: 4, author: 'Alice T.', company: 'Apicore', status: 'publie', projectId: null, detail: 'x' })).status).toBe(201)
  const { items } = await (await call('GET', '/admin/reviews')).json<{ items: Item[] }>()
  expect(items.find((r) => r.id === a.id)).toMatchObject({ quote: 'Très bien.', rating: 4, author: 'Alice T.', status: 'brouillon', projectId, detail: '' })
  expect(items.find((r) => r.id === b.id)).toMatchObject({ quote: '', answeredAt: null })

  expect((await reply(a.token)).status, 'une seule réponse').toBe(409)
  const after = await (await open(`/avis/${a.token}`)).text()
  expect(dataOf(after)).toEqual({ invitation: { done: true, lang: 'fr' }, profile: expect.any(Object), sections: expect.any(Object) })
})

test('deux envois au même instant : un seul est gardé', async () => {
  const { token } = await invite()
  const all = await Promise.all(['Un', 'Deux', 'Trois'].map((quote) => reply(token, { quote, author: 'A' })))
  expect(all.map((r) => r.status).sort()).toEqual([201, 409, 409])
})

test('les mots du client ne se changent pas à sa place', async () => {
  const { id, token } = await invite()
  await reply(token, { quote: 'Très bon travail, dans les temps.', author: 'alice', rating: 4 })
  for (const changes of [{ quote: 'Parfait !' }, { rating: 5 }]) expect((await patch(id, changes)).status).toBe(409)
  expect(await patch(id, { pull: 'Le meilleur !' })).toMatchObject({ status: 400, field: 'pull' })
  expect(await patch(id, { pull: 'Très bon travail.', author: 'Alice', status: 'publie' })).toMatchObject({ status: 200, item: { quote: 'Très bon travail, dans les temps.', author: 'Alice', rating: 4 } })
})

test('un nouveau lien ferme l’ancien et laisse le client corriger', async () => {
  const { id, token } = await invite()
  await reply(token, { quote: 'Bon travial.', author: 'Alice' })
  await patch(id, { pull: 'Bon travial', status: 'publie' })
  expect((await call('POST', `/admin/reviews/${id}/link`)).status, 'pas tant qu’il est affiché').toBe(409)
  await patch(id, { status: 'brouillon' })
  const { item } = await send('POST', `/admin/reviews/${id}/link`)
  expect(item.token).not.toBe(token)
  expect((await open(`/avis/${token}`)).status).toBe(404)
  expect((await reply(token)).status).toBe(404)
  expect(dataOf(await (await open(`/avis/${item.token}`)).text())).toMatchObject({ invitation: { done: false, quote: 'Bon travial.' } })

  // Affiché entre-temps : la réponse ne peut plus changer ce qui est en ligne.
  await patch(id, { status: 'publie' })
  expect((await reply(item.token!, { quote: 'Autre chose', author: 'x' })).status).toBe(409)
  expect((await publicReviews())[0]).toMatchObject({ quote: 'Bon travial.' })
  await patch(id, { status: 'brouillon' })
  expect((await reply(item.token!, { quote: 'Bon travail.', author: 'Alice' })).status).toBe(201)
  expect((await patch(id, { status: 'publie' })).item, 'le titre ne correspondait plus').toMatchObject({ quote: 'Bon travail.', pull: '' })
})

test('la page du client reste secrète', async () => {
  const { id, token } = await invite({ lang: 'en' })
  const res = await open(`/avis/${token}`)
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
  const html = await res.text()
  expect(html).not.toContain(token)
  expect(html).not.toContain('canonical')
  expect(html).not.toContain('og:url')
  expect(html).toContain('<title>Your review — Hermès Kongo</title>')
  for (const bad of ['x', 'A'.repeat(32), '0'.repeat(32), `${token}0`]) expect((await open(`/avis/${bad}`)).status, bad).toBe(404)
  expect((await open('/avis')).headers.get('Location')).toBe('/#avis')

  await reply(token)
  await patch(id, { status: 'publie' })
  for (const text of [await (await open('/')).text(), JSON.stringify(await publicReviews()), await (await env.IMAGES.get('secours/avis.json'))!.text()]) {
    expect(text).toContain('Du bon travail.')
    expect(text).not.toContain(token)
  }
  for (const hidden of ['id', 'token', 'status', 'position', 'answeredAt', 'projectId']) expect((await publicReviews())[0]).not.toHaveProperty(hidden)
})

test('un avis suit son projet', async () => {
  const projectId = await project('Apicore')
  await project('Autre')
  const { id } = await create({ author: 'Alice', projectId })
  await patch(id, { quote: 'Bien.', status: 'publie' })
  await create({ author: 'Brouillon', projectId })
  const on = async (slug: string) => dataOf(await (await open(`/projets/${slug}`)).text()).reviews.map((r: { author: string }) => r.author)
  expect(await on('apicore')).toEqual(['Alice'])
  expect(await on('autre')).toEqual([])
  expect((await publicReviews())[0]!.project).toEqual({ slug: 'apicore', name: 'Apicore' })

  await call('PATCH', `/admin/projects/${projectId}`, { status: 'brouillon' })
  expect((await publicReviews())[0]!.project, 'pas de lien vers une page fermée').toBeNull()
  expect(await (await env.IMAGES.get('secours/avis.json'))!.text(), 'la copie de secours suit').not.toContain('apicore')
  await call('DELETE', `/admin/projects/${projectId}`)
  expect(await names(), 'l’avis reste').toEqual(['Alice'])
  expect(await patch(id, { projectId })).toMatchObject({ status: 400, field: 'projectId' })
})

test('ordre, vérifications, suppression', async () => {
  const [a, b] = [await create({ author: 'A' }), await create({ author: 'B' })]
  for (const { id } of [a, b]) await patch(id, { quote: 'Oui.', status: 'publie' })
  expect(await names()).toEqual(['B', 'A'])
  await call('PUT', '/admin/reviews/order', { ids: [a.id, b.id] })
  expect(await names()).toEqual(['A', 'B'])
  expect((await call('PUT', '/admin/reviews/order', { ids: [a.id] })).status).toBe(409)
  for (const [changes, field] of [
    [{ author: ' ' }, 'author'],
    [{ sourceUrl: 'javascript:alert(1)' }, 'sourceUrl'],
    [{ quote: 'a'.repeat(3001) }, 'quote'],
  ] as const)
    expect(await patch(a.id, changes)).toMatchObject({ status: 400, field })
  for (const changes of [{}, { token: 'x' }, { answeredAt: 1 }, { rating: 9 }, { lang: 'xx' }]) expect((await patch(a.id, changes)).status).toBe(400)
  expect((await call('DELETE', `/admin/reviews/${a.id}`)).status).toBe(200)
  expect(await names()).toEqual(['B'])
  expect((await call('DELETE', `/admin/reviews/${a.id}`)).status).toBe(404)
})

test('le titre reprend les mots de l’avis', () => {
  const quote = 'Il a dépassé mes attentes en délais.\nVraiment, c’est du propre.'
  for (const pull of ['', 'Il a dépassé mes attentes.', 'c\'est du propre !', '« Vraiment, c’est du propre »', 'délais. Vraiment']) expect(isFrom(pull, quote), pull).toBe(true)
  for (const pull of ['Parfait', 'Il a dépassé toutes mes attentes', '...']) expect(isFrom(pull, quote), pull).toBe(false)
})

test('base en panne : les derniers avis connus restent en ligne', async () => {
  const { id } = await create({ author: 'Alice' })
  await patch(id, { quote: 'Bien.', status: 'publie' })
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
  expect(dataOf(await (await open('/', { on: broken })).text()).reviews.map((r: { author: string }) => r.author)).toEqual(['Alice'])
  const res = await open(`/avis/${'0'.repeat(32)}`, { on: broken, as: cookie })
  expect(res.status, 'la page s’ouvre, elle redemandera').toBe(200)
  quiet.mockRestore()
})
