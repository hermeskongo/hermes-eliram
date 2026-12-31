import { env } from 'cloudflare:workers'
import { beforeEach, expect, test, vi } from 'vitest'
import { content as site, projectTypes } from '../src/content.js'
import { SECTIONS, type JourneyContent, type SectionContents, type SectionName, type ServicesContent, type ToolsContent } from '../server/db/schema'
import { broken, call, cookie, dataOf, open, reset } from './tools'

type Version<C> = { id: number; content: C }
type Screen<C> = { status: number; live: Version<C>; draft: C | null; previous: Version<C>[]; error?: string; field?: string }

const send = async <N extends SectionName>(name: N, method: string, path = '', body?: object, as?: string) => {
  const res = await call(method, `/admin/sections/${name}${path}`, body, as)
  return { status: res.status, ...(await res.json<object>()) } as Screen<SectionContents[N]>
}
const live = async <N extends SectionName>(name: N) => structuredClone((await send(name, 'GET')).live.content)
const publish = <N extends SectionName>(name: N, content: SectionContents[N]) => send(name, 'POST', '/publish', content)
const page = async (path = '/', options = {}) => dataOf(await (await open(path, options)).text())
type Public = { title: string; tabs: { id: string; items: { title: string }[]; join: object | null }[] }
const names = (services: Public) => services.tabs.map((t) => t.items.map((s) => s.title))

beforeEach(reset)

test('sans connexion, on ne peut ni lire un brouillon ni rien changer', async () => {
  for (const name of SECTIONS) {
    const content = { ...(await live(name)), title: 'Pas encore public' }
    await send(name, 'PUT', '/draft', content)
    for (const [method, path, body] of [['GET', ''], ['PUT', '/draft', content], ['DELETE', '/draft'], ['POST', '/publish', content], ['POST', '/versions/1/restore']] as const)
      expect((await call(method, `/admin/sections/${name}${path}`, body, '')).status, `${name} ${method} ${path}`).toBe(401)
    for (const path of ['/', `/?apercu=${name}`, '/?apercu']) expect(await (await open(path)).text(), path).not.toContain('Pas encore public')
    expect(await (await call('GET', `/common?apercu=${name}`, undefined, '')).text()).not.toContain('Pas encore public')
    expect((await send(name, 'GET')).draft?.title).toBe('Pas encore public')
  }
})

test('l’aperçu montre la section demandée, et elle seule', async () => {
  for (const name of SECTIONS) await send(name, 'PUT', '/draft', { ...(await live(name)), title: `Brouillon ${name}` })
  const usual = (await page()).sections
  for (const name of SECTIONS) {
    const res = await open(`/?apercu=${name}`, { as: cookie })
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    const data = dataOf(await res.text())
    expect(data.preview).toBe(name)
    expect(data.sections).toEqual({ ...usual, [name]: { ...usual[name], title: `Brouillon ${name}` } })
    expect((await (await call('GET', `/common?apercu=${name}`)).json<{ preview: string }>()).preview).toBe(name)
  }
  for (const path of ['/', '/?apercu', '/projets/x?apercu=services']) expect((await page(path, { as: cookie })).sections, path).toEqual(usual)
})

test('chaque section se publie à part, et l’on peut revenir en arrière', async () => {
  const first = (await send('services', 'GET')).live
  await send('parcours', 'PUT', '/draft', { ...(await live('parcours')), title: 'Pas prêt' })
  expect(await publish('services', { ...first.content, title: 'B' })).toMatchObject({ status: 200, draft: null, live: { content: { title: 'B' } } })
  const { previous } = await publish('services', { ...first.content, title: 'C' })
  expect(previous.map((v) => v.content.title)).toEqual(['B', first.content.title])
  expect(await send('parcours', 'GET')).toMatchObject({ draft: { title: 'Pas prêt' }, previous: [] })
  expect((await page()).sections).toMatchObject({ services: { title: 'C' }, parcours: { title: 'Mon parcours dans la tech' }, outils: { title: 'Les outils avec lesquels je travaille' } })

  await send('services', 'PUT', '/draft', { ...first.content, title: 'D' })
  expect((await send('services', 'POST', `/versions/${first.id}/restore`)).status, 'un brouillon n’est jamais écrasé').toBe(409)
  await send('services', 'DELETE', '/draft')
  const other = (await send('parcours', 'GET')).live.id
  expect((await send('services', 'POST', `/versions/${other}/restore`)).status, 'la version d’une autre section').toBe(404)
  expect((await send('services', 'POST', `/versions/${first.id}/restore`)).live.content).toEqual(first.content)
  expect((await send('services', 'PUT', '/draft', first.content)).draft, 'rien de changé : pas de brouillon').toBeNull()
})

test('dix versions gardées par section, sans toucher aux autres', async () => {
  const first = (await send('outils', 'GET')).live
  for (let i = 0; i < 12; i++) await publish('outils', { ...first.content, title: `v${i}` })
  expect((await send('outils', 'GET')).previous.map((v) => v.content.title)).toEqual([...Array(10).keys()].map((i) => `v${10 - i}`))
  const { results } = await env.DB.prepare('SELECT section, count(*) AS n FROM section_versions GROUP BY section ORDER BY section').all()
  expect(results).toEqual([{ section: 'outils', n: 11 }, { section: 'parcours', n: 1 }, { section: 'services', n: 1 }])
  await env.DB.prepare("INSERT INTO section_versions (id, section, published_at, content) VALUES (?, 'outils', 0, ?)").bind(first.id, JSON.stringify(first.content)).run()
})

test('un service masqué, un onglet vide, une rangée vide ne partent pas sur le site', async () => {
  const services = await live('services')
  services.tabs[0]!.items[1]!.shown = false
  services.join.shown = false
  await publish('services', services)
  const html = await (await open('/')).text()
  expect(html).not.toContain('Une API documentée')
  expect(html).not.toContain('Intégrer votre équipe')
  let shown = (await page()).sections.services as Public
  expect(names(shown)).toEqual([['SaaS et outils métier', 'Plateforme web', 'Application mobile'], ['Site vitrine', 'Boutique en ligne', 'Application mobile', 'Reprise de projet']])
  expect(shown.tabs[0]!.items[0]).not.toHaveProperty('shown')
  expect((await page('/', { as: cookie })).sections.services.tabs[0].join).toBeNull()

  services.tabs[1]!.items = []
  await publish('services', services)
  shown = (await page()).sections.services
  expect(shown.tabs.map((t) => t.id)).toEqual(['entreprises'])
  services.tabs[0]!.items = []
  services.join.shown = true
  await publish('services', services)
  expect((await page()).sections.services.tabs, 'la carte « collaboration » suffit à garder l’onglet').toHaveLength(1)

  const outils = await live('outils')
  outils.rows[1] = []
  await publish('outils', outils)
  expect((await page()).sections.outils.rows).toEqual([outils.rows[0], outils.rows[2]])
  expect((await live('outils')).rows).toHaveLength(3)
})

test('les types de projet du formulaire suivent les services en ligne', async () => {
  expect(projectTypes((await page()).sections.services), 'avec les textes d’origine : la même liste').toEqual(site.contact.types)
  const services = await live('services')
  services.tabs[0]!.items[0]!.title = 'Logiciel sur mesure'
  services.tabs[0]!.items[3]!.shown = false // « Application mobile » reste dans l'autre onglet
  services.tabs[1]!.items[0]!.shown = false
  await publish('services', services)
  expect(projectTypes((await page('/projets/x')).sections.services)).toEqual([
    'Application mobile', 'Plateforme web', 'Boutique en ligne', 'API et intégrations', 'Logiciel sur mesure', 'Serveur et mise en production', 'Reprise de projet', 'Collaboration à distance', 'Autre',
  ])
})

test('ce qui est écrit est vérifié', async () => {
  const wrong = async <N extends SectionName>(name: N, change: (content: SectionContents[N]) => void, field?: string) => {
    const content = await live(name)
    change(content)
    for (const [method, path] of [['PUT', '/draft'], ['POST', '/publish']] as const) {
      const res = await send(name, method, path, content)
      expect({ status: res.status, field: res.field }, `${name} ${field}`).toEqual({ status: 400, field })
    }
  }
  const S = (change: (c: ServicesContent) => void, field?: string) => wrong('services', change, field)
  await S((c) => (c.title = ' '), 'title')
  await S((c) => (c.tabs[1]!.items[2]!.title = ''), 'tabs.1.items.2.title')
  await S((c) => (c.tabs[0]!.items[1]!.title = 'x'.repeat(61)), 'tabs.0.items.1.title')
  await S((c) => (c.tabs[0]!.items[2]!.title = 'API et intégrations'), 'tabs.0.items.2.title')
  await S((c) => (c.tabs[0]!.items[0]!.desc = ''), 'tabs.0.items.0.desc')
  await S((c) => (c.tabs[0]!.items[0]!.visual = 'autre' as never), 'tabs.0.items.0.visual')
  await S((c) => c.tabs.pop(), 'tabs')
  await S((c) => (c.steps[0]!.title = ''), 'steps.0.title')
  await S((c) => delete (c as Partial<ServicesContent>).join)
  const P = (change: (c: JourneyContent) => void, field?: string) => wrong('parcours', change, field)
  await P((c) => (c.steps[3]!.period = ''), 'steps.3.period')
  await P((c) => (c.steps[0]!.text = ''), 'steps.0.text')
  await P((c) => (c.steps[0]!.linkUrl = 'javascript:alert(1)'), 'steps.0.linkUrl')
  await P((c) => (c.steps[0]!.linkUrl = 'https://exemple.com'), 'steps.0.linkLabel')
  await P((c) => (c.steps[0]!.linkLabel = 'Voir'), 'steps.0.linkUrl')
  await P((c) => (c.steps[0]!.tags = Array(9).fill('x')), 'steps.0.tags')
  const T = (change: (c: ToolsContent) => void, field?: string) => wrong('outils', change, field)
  await T((c) => (c.rows[0]![0]!.logo = '../../admin'), 'rows.0.0.logo')
  await T((c) => (c.rows[2]![1]!.name = ''), 'rows.2.1.name')
  await T((c) => c.rows.push([]), 'rows')
  for (const name of SECTIONS) expect(await send(name, 'GET')).toMatchObject({ draft: null, previous: [] })
  expect((await call('GET', '/admin/sections/autre')).status).toBe(404)
})

test('base en panne : les dernières sections publiées restent en ligne', async () => {
  await publish('parcours', { ...(await live('parcours')), title: 'Le dernier' })
  await send('parcours', 'PUT', '/draft', { ...(await live('parcours')), title: 'Pas prêt' })
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
  const { sections } = await page('/', { on: broken })
  expect(sections.parcours.title).toBe('Le dernier')
  expect(sections.services.tabs).toHaveLength(2)
  await env.IMAGES.delete('secours/sections.json')
  const res = await open('/', { on: broken })
  expect(res.status).toBe(200)
  expect(dataOf(await res.text()) ?? {}).not.toHaveProperty('sections')
  quiet.mockRestore()
})
