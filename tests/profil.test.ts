import { env } from 'cloudflare:workers'
import { beforeEach, expect, test, vi } from 'vitest'
import type { ProfileContent } from '../server/db/schema'
import { broken, call, cookie, dataOf, open, reset } from './tools'

type Screen = { live: { id: number; content: ProfileContent }; draft: ProfileContent | null; availability: object; previous: { id: number; content: ProfileContent }[] }
type Public = ProfileContent & { cv: { fr: string; en: string }; available: boolean; note: string }

const send = async (method: string, path: string, body?: object, as?: string) => {
  const res = await call(method, `/admin/profile${path}`, body, as)
  return { status: res.status, ...(await res.json<Screen & { error?: string; field?: string }>()) }
}
const screen = () => send('GET', '')
const edit = async (part: Partial<ProfileContent>): Promise<ProfileContent> => ({ ...(await screen()).live.content, ...part })
const publish = async (part: Partial<ProfileContent>) => send('POST', '/publish', await edit(part))
const online = async () => (await (await call('GET', '/common', undefined, '')).json<{ profile: Public }>()).profile
const home = async (path = '/', options = {}) => dataOf(await (await open(path, options)).text()).profile as Public
const pdf = (text: string) => new TextEncoder().encode(`%PDF-1.7 ${text}`)
const upload = async (text = 'x') => (await (await call('POST', '/admin/documents', pdf(text))).json<{ name: string }>()).name
const stored = async (prefix: string) => (await env.IMAGES.list({ prefix })).objects.map((o) => o.key.slice(prefix.length)).sort()

beforeEach(reset)

test('sans connexion, on ne peut ni lire le brouillon ni rien changer', async () => {
  const name = await upload('secret')
  await send('PUT', '/draft', await edit({ intro: 'Pas encore public', cvEn: name }))
  const content = await edit({ intro: 'Piraté' })
  for (const [method, path, body] of [
    ['GET', '/admin/profile'],
    ['PUT', '/admin/profile/availability', { available: false, availableNote: '', busyNote: 'x' }],
    ['PUT', '/admin/profile/draft', content],
    ['DELETE', '/admin/profile/draft'],
    ['POST', '/admin/profile/publish', content],
    ['POST', '/admin/profile/versions/1/restore'],
    ['POST', '/admin/documents', pdf('x')],
    ['GET', `/admin/documents/${name}`],
  ] as const)
    expect((await call(method, path, body, '')).status, `${method} ${path}`).toBe(401)
  for (const path of ['/', '/?apercu', '/projets/x?apercu']) expect(await (await open(path)).text(), path).not.toContain('Pas encore public')
  expect(await (await call('GET', '/common?apercu', undefined, '')).text()).not.toContain('Pas encore public')
  expect((await open(`/cv/${name}`)).status).toBe(404)
  expect((await screen()).draft?.intro).toBe('Pas encore public')
})

test('un brouillon : enregistré, vu en aperçu, publié ou abandonné', async () => {
  const before = (await online()).intro
  expect((await send('PUT', '/draft', await edit({ intro: 'Nouveau' }))).draft?.intro).toBe('Nouveau')
  expect((await online()).intro).toBe(before)
  expect(await home()).toMatchObject({ intro: before })
  const seen = await open('/?apercu', { as: cookie })
  expect(seen.headers.get('Cache-Control')).toBe('private, no-store')
  expect(dataOf(await seen.text())).toMatchObject({ profile: { intro: 'Nouveau' }, preview: 'profil' })
  const usual = dataOf(await (await open('/', { as: cookie })).text())
  expect(usual.profile.intro, 'sans « ?apercu », la page de tout le monde').toBe(before)
  expect(usual).not.toHaveProperty('preview')

  expect((await send('DELETE', '/draft')).draft).toBeNull()
  expect((await home('/?apercu', { as: cookie })).intro).toBe(before)
  expect((await send('PUT', '/draft', await edit({}))).draft, 'rien de changé : pas de brouillon').toBeNull()

  await send('PUT', '/draft', await edit({ intro: 'Nouveau' }))
  expect(await publish({ intro: 'Publié' })).toMatchObject({ status: 200, draft: null, live: { content: { intro: 'Publié' } } })
  expect((await online()).intro).toBe('Publié')
  expect((await home()).intro).toBe('Publié')
})

test('revenir à une version précédente', async () => {
  const first = (await screen()).live
  await publish({ intro: 'B' })
  const { previous } = await publish({ intro: 'C' })
  expect(previous.map((v) => v.content.intro)).toEqual(['B', first.content.intro])

  await send('PUT', '/draft', await edit({ intro: 'D' }))
  expect((await send('POST', `/versions/${first.id}/restore`)).status, 'un brouillon n’est jamais écrasé').toBe(409)
  expect((await screen()).draft?.intro).toBe('D')
  await send('DELETE', '/draft')

  expect((await send('POST', `/versions/${first.id}/restore`)).live.content).toEqual(first.content)
  expect((await online()).intro).toBe(first.content.intro)
  expect((await screen()).previous.map((v) => v.content.intro), 'et on peut revenir de ce retour').toEqual(['C', 'B'])
  for (const id of ['9999', 'abc']) expect((await send('POST', `/versions/${id}/restore`)).status).toBe(404)

  for (let i = 0; i < 12; i++) await publish({ intro: `v${i}` })
  expect((await screen()).previous.map((v) => v.content.intro)).toEqual([...Array(10).keys()].map((i) => `v${10 - i}`))
  // La version d'origine a été effacée : on la remet pour les tests suivants.
  await env.DB.prepare('INSERT INTO profile_versions (id, published_at, content) VALUES (1, 0, ?)').bind(JSON.stringify(first.content)).run()
})

test('la disponibilité : tout de suite en ligne, et à part des versions', async () => {
  const set = (body: object) => send('PUT', '/availability', { available: false, availableNote: 'Missions', busyNote: '', ...body })
  expect(await online()).toMatchObject({ available: true, note: 'Missions et collaborations' })
  expect(await set({ busyNote: ' ' })).toMatchObject({ status: 400, field: 'busyNote' })
  expect(await set({ available: true, availableNote: '' })).toMatchObject({ status: 400, field: 'availableNote' })
  expect(await set({ busyNote: 'x'.repeat(61) })).toMatchObject({ status: 400, field: 'busyNote' })
  expect((await set({ busyNote: 'Libre en mars' })).status).toBe(200)
  expect(await home()).toMatchObject({ available: false, note: 'Libre en mars' })
  expect(await home()).not.toHaveProperty('availableNote')

  await publish({ intro: 'B' })
  const { previous } = await screen()
  await send('POST', `/versions/${previous[0]!.id}/restore`)
  expect(await online()).toMatchObject({ available: false, note: 'Libre en mars' })
})

test('ce qui est écrit est vérifié', async () => {
  for (const [part, field] of [
    [{ headline: ' ' }, 'headline'],
    [{ headline: 'a\nb\nc\nd\ne' }, 'headline'],
    [{ about: '' }, 'about'],
    [{ photo: 'https://ailleurs.test/x.jpg' }, 'photo'],
    [{ photo: '' }, 'photo'],
    [{ photoX: 101 }, 'photoX'],
    [{ cvFr: '../secours/profil.json' }, 'cvFr'],
    [{ email: 'hermes' }, 'email'],
    [{ whatsapp: '07 42 59 08' }, 'whatsapp'],
    [{ whatsapp: '+226 07 abc' }, 'whatsapp'],
    [{ stats: [{ value: '', label: 'x' }] }, 'stats.0.value'],
    [{ socials: [{ label: 'x', url: 'javascript:alert(1)' }] }, 'socials.0.url'],
  ] as const) {
    const content = await edit(part as Partial<ProfileContent>)
    for (const [method, path] of [['PUT', '/draft'], ['POST', '/publish']] as const) expect(await send(method, path, content), JSON.stringify(part)).toMatchObject({ status: 400, field })
  }
  const { headline, ...rest } = await edit({})
  expect((await send('POST', '/publish', rest)).status, 'un champ manquant n’efface rien').toBe(400)
  expect((await screen()).previous).toEqual([])
  expect((await publish({ headline: ' Un \n\n deux ' })).live.content.headline).toBe('Un\ndeux')
})

test('le CV : remplacé sans changer d’adresse', async () => {
  const FR = '/cv/CV-Hermes-KONGO.pdf'
  const EN = '/cv/CV-Hermes-KONGO-EN.pdf'
  const read = async (path: string, on = {}) => (await open(path, on)).text()
  expect(await read(FR)).toBe('CV du dépôt')
  expect((await open(EN)).status).toBe(404)
  expect((await online()).cv).toEqual({ fr: FR, en: '' })
  expect((await call('POST', '/admin/documents', new TextEncoder().encode('<html>'))).status).toBe(415)
  expect((await call('POST', '/admin/documents', new Uint8Array(5120 * 1024 + 1))).status).toBe(413)

  const [fr, en] = [await upload('fr'), await upload('en')]
  await send('PUT', '/draft', await edit({ cvFr: fr, cvEn: en }))
  expect(await read(FR), 'pas avant la publication').toBe('CV du dépôt')
  const preview = (await home('/?apercu', { as: cookie })).cv
  expect(await (await call('GET', preview.en.replace('/api', ''))).text()).toBe('%PDF-1.7 en')
  await publish({ cvFr: fr, cvEn: en })
  const res = await open(FR)
  expect(res.headers.get('Content-Type')).toBe('application/pdf')
  expect(res.headers.get('Cache-Control')).toContain('must-revalidate')
  expect([await res.text(), await read(EN)]).toEqual(['%PDF-1.7 fr', '%PDF-1.7 en'])
  expect((await online()).cv).toEqual({ fr: FR, en: EN })

  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
  expect(await read(FR, { on: broken }), 'base en panne').toBe('%PDF-1.7 fr')
  await env.IMAGES.delete(`cv/${fr}`)
  expect(await read(FR), 'fichier perdu : celui du dépôt').toBe('CV du dépôt')
  quiet.mockRestore()
})

test('photo et CV : gardés tant qu’un brouillon ou une version les utilise', async () => {
  const photo = async () => (await (await call('POST', '/admin/images', Uint8Array.from([0xff, 0xd8, 0xff, 1]))).json<{ src: string }>()).src
  const [old, live, draft] = [await photo(), await photo(), await photo()]
  const [cv, lost] = [await upload(), await upload()]
  await photo() // jamais utilisée
  await publish({ photo: old, cvFr: cv })
  await publish({ photo: live, cvFr: '' })
  await send('PUT', '/draft', await edit({ photo: draft }))
  vi.useFakeTimers({ now: Date.now() + 2 * 864e5, toFake: ['Date'] })
  try {
    // Un changement ailleurs, sur un projet, ne doit pas les emporter non plus.
    const { item } = await (await call('POST', '/admin/projects', { name: 'A' })).json<{ item: { id: number } }>()
    await call('PATCH', `/admin/projects/${item.id}`, { name: 'B' })
    expect(await stored('projets/')).toEqual([old, live, draft].map((src) => src.slice(8)).sort())
    expect(await stored('cv/')).toEqual([cv])
    expect(await stored('cv/')).not.toContain(lost)
    await send('DELETE', '/draft')
    expect(await stored('projets/')).toEqual([old, live].map((src) => src.slice(8)).sort())
  } finally {
    vi.useRealTimers()
  }
})

test('base en panne : le dernier profil publié reste en ligne', async () => {
  await publish({ intro: 'Le dernier' })
  await send('PUT', '/availability', { available: false, availableNote: 'x', busyNote: 'Libre en mars' })
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
  expect(await home('/', { on: broken })).toMatchObject({ intro: 'Le dernier', available: false, note: 'Libre en mars' })
  await env.IMAGES.delete('secours/profil.json')
  const res = await open('/', { on: broken })
  expect(res.status).toBe(200)
  expect(dataOf(await res.text()) ?? {}).not.toHaveProperty('profile')
  quiet.mockRestore()
})
