import { env } from 'cloudflare:workers'
import { app } from '../server/app'
import { site } from '../server/site'

/* Ce que les tests de l'espace privé et du site partagent. */
const SITE = 'https://site.test'
const HTML = `<!doctype html><html><head><title>Accueil</title><meta name="description" content="Accueil"><link rel="canonical" href="https://hermes-eliram.pages.dev/">
<meta property="og:title" content="Accueil"><meta property="og:url" content="x"><meta property="og:image" content="https://hermes-eliram.pages.dev/og.jpg"><meta property="og:image:width" content="1200"></head><body><div id="root"></div></body></html>`
export const bindings = { ...env, ASSETS: { fetch: async (url: string) => new Response(url.endsWith('.pdf') ? 'CV du dépôt' : HTML) } } as unknown as typeof env
export const broken = { ...bindings, DB: { prepare: () => { throw new Error('base en panne') } } } as unknown as typeof env

export let cookie = ''
export const call = (method: string, path: string, body?: unknown, use = cookie) =>
  app.request(
    `${SITE}/api${path}`,
    {
      method,
      headers: { Origin: SITE, Cookie: use, ...(body !== undefined && !(body instanceof Uint8Array) && { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body),
    },
    bindings
  )
export const open = (path: string, { as = '', on = bindings, headers = {} }: { as?: string; on?: typeof env; headers?: Record<string, string> } = {}) => site.request(SITE + path, { headers: { Cookie: as, ...headers } }, on)
export const dataOf = (html: string) => JSON.parse(/<script type="application\/json" id="data">(.*?)<\/script>/s.exec(html)?.[1] ?? 'null')

/* Vide la base et les fichiers, remet le profil et les sections d'origine, puis se connecte. */
export async function reset() {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM profile_versions WHERE id > 1'),
    env.DB.prepare("UPDATE profile SET available = 1, available_note = 'Missions et collaborations', busy_note = '', draft = NULL"),
    env.DB.prepare('DELETE FROM section_versions WHERE id > 3'),
    env.DB.prepare('UPDATE sections SET draft = NULL'),
  ])
  await env.DB.batch(['articles', 'reviews', 'projects', 'sessions', 'limits'].map((t) => env.DB.prepare(`DELETE FROM ${t}`)))
  const all = (await env.IMAGES.list()).objects.map((o) => o.key)
  if (all.length) await env.IMAGES.delete(all)
  const res = await call('POST', '/session', { password: env.TEST_PASSWORD })
  cookie = res.headers.get('Set-Cookie')!.split(';')[0]!
}
