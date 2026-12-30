import { env } from 'cloudflare:workers'
import { beforeEach, expect, test, vi } from 'vitest'
import { imagesOf, minutesOf, toBlocks } from '../server/modules/articles/text'
import { broken, call, cookie, dataOf, open, reset } from './tools'

type Content = { title: string; summary: string; topic: string; cover: string; body: string }
type Item = { id: number; slug: string; online: boolean; publishedAt: string | null; live: Content | null; draft: Content | null }
type Refusal = { error: string; field?: string }
const text = (part: Partial<Content> = {}): Content => ({ title: 'Bien choisir', summary: 'Un résumé.', topic: 'conseils', cover: '', body: 'Le texte.', ...part })

const create = async (title: string) => {
  const res = await call('POST', '/admin/articles', { title })
  expect(res.status).toBe(201)
  return (await res.json<{ item: Item }>()).item
}
const send = (what: 'draft' | 'publish', { id, slug }: Pick<Item, 'id' | 'slug'>, content: Partial<Content> = {}) =>
  call(what === 'draft' ? 'PUT' : 'POST', `/admin/articles/${id}/${what}`, { slug, content: text(content) })
const done = async (res: Response) => {
  expect(res.status, await res.clone().text()).toBe(200)
  return (await res.json<{ item: Item }>()).item
}
const refused = async (res: Response) => ({ status: res.status, ...(await res.json<Refusal>()) })
const publish = async (title: string, content: Partial<Content> = {}) => done(await send('publish', await create(title), { title, ...content }))
const titles = async () => (await (await call('GET', '/articles', undefined, '')).json<{ articles: { title: string }[] }>()).articles.map((a) => a.title)
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 1])
const upload = async () => (await (await call('POST', '/admin/images', jpeg)).json<{ src: string }>()).src

beforeEach(reset)

test('sans connexion, on ne peut ni lire les brouillons ni rien changer', async () => {
  const item = await create('Secret')
  await done(await send('draft', item, { title: 'Secret', body: 'Pas encore public' }))
  const form = { slug: item.slug, content: text() }
  for (const [method, path, body] of [
    ['GET', ''],
    ['GET', `/${item.id}`],
    ['POST', '', { title: 'x' }],
    ['PUT', `/${item.id}/draft`, form],
    ['DELETE', `/${item.id}/draft`],
    ['POST', `/${item.id}/publish`, form],
    ['POST', `/${item.id}/hide`],
    ['DELETE', `/${item.id}`],
  ] as const)
    expect((await call(method, `/admin/articles${path}`, body, '')).status, `${method} ${path}`).toBe(401)
  expect(await titles()).toEqual([])
  for (const path of ['/articles/secret', '/articles/secret?apercu']) {
    expect((await call('GET', path, undefined, '')).status).toBe(404)
    const res = await open(path)
    expect(res.status, path).toBe(404)
    expect(await res.text()).not.toContain('Pas encore public')
  }
  for (const path of ['/', '/articles']) expect(await (await open(path)).text()).not.toContain('Secret')
})

test('un brouillon s’ouvre en aperçu, et ne se garde nulle part', async () => {
  await done(await send('draft', await create('Secret'), { title: 'Secret' }))
  const res = await open('/articles/secret?apercu', { as: cookie })
  expect(res.status).toBe(200)
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
  expect(dataOf(await res.text())).toMatchObject({ draft: true, article: { title: 'Secret', date: null } })
  expect((await open('/articles/secret', { as: cookie })).status, 'sans « ?apercu », comme un visiteur').toBe(404)
})

test('publier, modifier sans rien montrer, publier de nouveau, retirer', async () => {
  const first = await publish('Un')
  expect(first).toMatchObject({ online: true, draft: null, live: { title: 'Un' } })
  expect(await titles()).toEqual(['Un'])

  const edited = await done(await send('draft', first, { title: 'Deux' }))
  expect(edited).toMatchObject({ live: { title: 'Un' }, draft: { title: 'Deux' }, online: true })
  expect(await titles()).toEqual(['Un'])
  const page = async (path: string, as = '') => dataOf(await (await open(path, { as })).text()).article.title
  expect(await page('/articles/un')).toBe('Un')
  expect(await page('/articles/un?apercu')).toBe('Un')
  expect(await page('/articles/un?apercu', cookie)).toBe('Deux')
  expect(await page('/articles/un', cookie)).toBe('Un')
  const list = await (await call('GET', '/admin/articles')).json<{ items: object[] }>()
  expect(list.items).toEqual([{ id: first.id, title: 'Deux', cover: '', online: true, publishedAt: first.publishedAt, pending: true }])

  expect((await done(await send('draft', first, { title: 'Un' }))).draft, 'revenu au même texte').toBeNull()
  await done(await send('draft', first, { title: 'Deux' }))
  expect((await done(await call('DELETE', `/admin/articles/${first.id}/draft`))).draft).toBeNull()
  const again = await done(await send('publish', first, { title: 'Trois' }))
  expect(again.publishedAt, 'la date reste celle de la première fois').toBe(first.publishedAt)
  expect(await titles()).toEqual(['Trois'])

  expect(await done(await call('POST', `/admin/articles/${first.id}/hide`))).toMatchObject({ online: false, live: { title: 'Trois' } })
  expect(await titles()).toEqual([])
  expect((await open('/articles/un')).status).toBe(404)
  await done(await send('publish', first, { title: 'Trois' }))
  expect(await titles()).toEqual(['Trois'])
})

test('un article jamais publié ne s’abandonne pas, et il lui faut un résumé et un texte', async () => {
  const item = await create('Un')
  expect((await call('DELETE', `/admin/articles/${item.id}/draft`)).status).toBe(409)
  expect(await refused(await send('publish', item, { summary: ' ' }))).toMatchObject({ status: 400, field: 'summary' })
  expect(await refused(await send('publish', item, { body: ' \n ' }))).toMatchObject({ status: 400, field: 'body' })
  expect(await titles()).toEqual([])
  await done(await send('draft', item, { summary: '', body: '' }))
})

test('l’adresse : unique, et figée dès la première publication', async () => {
  const [a, b] = [await create('Été à Ouaga'), await create('Été à Ouaga')]
  expect([a.slug, b.slug, (await create('日本')).slug]).toEqual(['ete-a-ouaga', 'ete-a-ouaga-2', 'article'])
  expect(await refused(await send('draft', { ...b, slug: a.slug }))).toMatchObject({ status: 409, field: 'slug' })
  expect(await refused(await send('publish', { ...b, slug: a.slug }))).toMatchObject({ status: 409, field: 'slug' })
  for (const slug of ['', 'A', 'a b', '../x']) expect((await send('draft', { ...b, slug })).status, slug).toBe(400)
  const moved = await done(await send('publish', { ...b, slug: 'ouaga' }))
  expect(moved.slug).toBe('ouaga')
  await call('POST', `/admin/articles/${b.id}/hide`)
  for (const what of ['draft', 'publish'] as const) expect(await refused(await send(what, { ...b, slug: 'autre' })), what).toMatchObject({ status: 409, field: 'slug' })
})

test('ce qui est écrit est vérifié', async () => {
  const item = await create('Un')
  for (const [content, field] of [
    [{ title: ' ' }, 'content.title'],
    [{ title: 'a'.repeat(121) }, 'content.title'],
    [{ summary: 'a'.repeat(301) }, 'content.summary'],
    [{ body: 'a'.repeat(60_001) }, 'content.body'],
    [{ cover: 'https://ailleurs.test/x.jpg' }, 'content.cover'],
    [{ topic: 'autre' }, 'content.topic'],
  ] as const)
    expect(await refused(await send('draft', item, content)), field).toMatchObject({ status: 400, field })
  const kept = await done(await send('draft', item, { body: '\r\n  \n```\n\tif (a)\u0000\n\t\tb\n```  \n\n' }))
  expect(kept.draft!.body, 'les retraits du code restent').toBe('```\n\tif (a)\n\t\tb\n```')
  for (const target of [9999, 'abc']) expect((await call('GET', `/admin/articles/${target}`)).status).toBe(404)
  expect((await send('publish', { ...item, id: 9999 })).status).toBe(404)
  expect((await call('POST', '/admin/articles', { title: ' ' })).status).toBe(400)
})

test('la page part avec ses données et son aperçu de lien', async () => {
  await publish('Ancien')
  await publish('Récent')
  await publish('Autre sujet', { topic: 'technique' })
  const cover = await upload()
  await publish('Un <b> « titre »', { summary: 'Dit "oui"\nà </script><script>alert(1)</script>', body: '</script><script>alert(2)</script>', cover })
  const res = await open('/articles/un-b-titre')
  expect(res.status).toBe(200)
  const html = await res.text()
  expect(html.replace(/"[^"]*"/g, '')).not.toContain('<script>alert')
  expect(html).toContain('&lt;b&gt;')
  expect(html).toContain(`content="https://hermes-eliram.pages.dev${cover}"`)
  expect(html).toContain('href="https://hermes-eliram.pages.dev/articles/un-b-titre"')
  const data = dataOf(html)
  expect(data).toMatchObject({ draft: false, blog: true, article: { topic: 'conseils', minutes: 1, cover } })
  expect(data.more.map((a: { title: string }) => a.title), 'la même rubrique d’abord').toEqual(['Récent', 'Ancien'])
  for (const hidden of ['id', 'online', 'draft', 'body']) expect(data.article).not.toHaveProperty(hidden)
  for (const hidden of ['body', 'blocks']) expect(data.more[0]).not.toHaveProperty(hidden)

  const missing = await open('/articles/inconnu')
  expect(missing.status).toBe(404)
  expect(dataOf(await missing.text())).toMatchObject({ article: null })
  expect((await open('/articles/recent/')).headers.get('Location')).toMatch(/\/articles\/recent$/)
  expect(await (await open('/articles')).text()).toContain('<title>Articles — Hermès Kongo</title>')
})

test('l’accueil montre les derniers, et le menu ne parle d’articles que s’il y en a', async () => {
  for (const path of ['/', '/articles', '/projets/inconnu']) expect(dataOf(await (await open(path)).text()), path).not.toHaveProperty('blog')
  expect(await (await call('GET', '/profile', undefined, '')).json()).toMatchObject({ blog: false })
  for (const title of ['A', 'B', 'C', 'D', 'E']) await publish(title)
  const home = dataOf(await (await open('/')).text())
  expect(home.articles.map((a: { title: string }) => a.title)).toEqual(['E', 'D', 'C', 'B'])
  expect(dataOf(await (await open('/articles')).text()).articles).toHaveLength(5)
  for (const path of ['/', '/projets/inconnu']) expect(dataOf(await (await open(path)).text()).blog, path).toBe(true)
  expect(await (await call('GET', '/profile', undefined, '')).json()).toMatchObject({ blog: true })
})

test('l’aperçu d’un article ne montre pas le brouillon du profil', async () => {
  const { live } = await (await call('GET', '/admin/profile')).json<{ live: { content: { headline: string } } }>()
  expect((await call('PUT', '/admin/profile/draft', { ...live.content, headline: 'Pas prêt' })).status).toBe(200)
  await publish('Un')
  const { profile } = dataOf(await (await open('/articles/un?apercu', { as: cookie })).text())
  expect(profile).toMatchObject({ headline: live.content.headline, preview: false })
})

test('base en panne : les articles publiés restent lisibles', async () => {
  const hidden = await publish('Retiré')
  await call('POST', `/admin/articles/${hidden.id}/hide`)
  const item = await publish('Un')
  await done(await send('draft', item, { title: 'Pas prêt' }))
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
  const home = dataOf(await (await open('/', { on: broken })).text())
  expect(home).toMatchObject({ blog: true, articles: [{ title: 'Un', date: item.publishedAt }] })
  const page = await open('/articles/un', { on: broken })
  expect(page.status).toBe(200)
  expect(dataOf(await page.text()).article.blocks).toEqual([{ t: 'p', c: ['Le texte.'] }])
  expect((await open('/articles/retire', { on: broken })).status).toBe(404)
  await env.IMAGES.delete('secours/articles.json')
  const res = await open('/articles/un', { on: broken })
  expect(res.status, 'sans copie, la page s’ouvre et redemandera').toBe(200)
  expect(dataOf(await res.text()) ?? {}).not.toHaveProperty('article')
  quiet.mockRestore()
})

test('les images d’un article, en ligne ou en brouillon, ne s’effacent pas', async () => {
  const [cover, inside, coming, lost] = [await upload(), await upload(), await upload(), await upload()]
  const item = await publish('Un', { cover, body: `Avant\n\n![légende](${inside}#1600x900)` })
  await done(await send('draft', item, { title: 'Un', body: `![](${coming})` }))
  vi.useFakeTimers({ now: Date.now() + 2 * 864e5, toFake: ['Date'] })
  try {
    const stored = async () => (await env.IMAGES.list({ prefix: 'projets/' })).objects.map((o) => `/images/${o.key.slice(8)}`).sort()
    await publish('Deux')
    expect(await stored()).toEqual([cover, inside, coming].sort())
    expect(await stored()).not.toContain(lost)
    expect((await call('DELETE', `/admin/articles/${item.id}`)).status).toBe(200)
    expect(await stored()).toEqual([])
  } finally {
    vi.useRealTimers()
  }
  expect((await call('DELETE', `/admin/articles/${item.id}`)).status).toBe(404)
})

test('le texte devient des blocs', () => {
  const src = `/images/${'a'.repeat(32)}.jpg`
  expect(toBlocks('# Un\n### Deux\nVoici **gras** et `x : y`\nligne « deux » : fin')).toEqual([
    { t: 'h2', c: ['Un'] },
    { t: 'h3', c: ['Deux'] },
    { t: 'p', c: ['Voici ', { t: 'b', c: ['gras'] }, ' et ', { t: 'code', text: 'x : y' }, { t: 'br' }, 'ligne « deux » : fin'] },
  ])
  expect(toBlocks('- a\n- b\n\n3. c')).toEqual([
    { t: 'ul', items: [[{ t: 'p', c: ['a'] }], [{ t: 'p', c: ['b'] }]] },
    { t: 'ol', start: 3, items: [[{ t: 'p', c: ['c'] }]] },
  ])
  expect(toBlocks('```js title\nif (a) ?\n```')).toEqual([{ t: 'code', lang: 'js', text: 'if (a) ?' }])
  expect(toBlocks(`Avant ![Un écran](${src}#800x600) après`)).toEqual([{ t: 'p', c: ['Avant '] }, { t: 'img', src, alt: 'Un écran', w: 800, h: 600 }, { t: 'p', c: [' après'] }])
  expect(toBlocks(`Avant\n![](${src})`).map((b) => b.t)).toEqual(['p', 'img'])
  expect(toBlocks('| a | b |\n|-|-|\n| 1 | 2 |')).toEqual([{ t: 'table', head: [['a'], ['b']], rows: [[['1'], ['2']]] }])
  expect(toBlocks('')).toEqual([])
})

test('un texte ne peut rien exécuter ni charger d’ailleurs', () => {
  for (const url of ['javascript:alert(1)', 'JaVaScript:alert(1)', 'data:text/html,x', 'vbscript:x', '//ailleurs.test', 'javascript&colon;alert(1)'])
    expect(JSON.stringify(toBlocks(`[ici](${url}) ![img](${url})`)), url).not.toContain('"href"')
  for (const url of ['https://a.fr/x', 'mailto:a@b.fr', '/projets/elgo', '#contact']) expect(toBlocks(`[ici](${url})`)).toEqual([{ t: 'p', c: [{ t: 'a', href: url, c: ['ici'] }] }])
  expect(toBlocks('![chat](https://ailleurs.test/x.jpg)'), 'un lien, pas une image').toEqual([{ t: 'p', c: [{ t: 'a', href: 'https://ailleurs.test/x.jpg', c: ['chat'] }] }])
  expect(toBlocks('<img src=x onerror=alert(1)>')).toEqual([{ t: 'p', c: ['<img src=x onerror=alert(1)>'] }])
})

test('temps de lecture et images d’un texte', () => {
  expect([minutesOf(''), minutesOf('mot '.repeat(1000)), minutesOf('```\n' + 'mot '.repeat(1000) + '\n```')]).toEqual([1, 5, 1])
  const [a, b] = ['a', 'b'].map((c) => `/images/${c.repeat(32)}.jpg`)
  expect(imagesOf(`![](${a}#1x2) et ${b}`)).toEqual([a, b])
})
