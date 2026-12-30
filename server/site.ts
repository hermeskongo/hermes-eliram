import { Hono, type Context } from 'hono'
import { trimTrailingSlash } from 'hono/trailing-slash'
import type { AppEnv } from './env'
import { openFile } from './modules/files/store'
import { findProfile } from './modules/profile/routes'
import { CV, openCv, type CvLang } from './modules/profile/store'
import { findPage } from './modules/projects/routes'
import { cardOf, published } from './modules/projects/store'
import { invitation } from './modules/reviews/routes'
import { publishedReviews } from './modules/reviews/store'

/*
  Les pages publiques. Le site reste construit une fois pour toutes ; au passage,
  le serveur y glisse les données à jour, et pour un projet le titre et l'image
  de l'aperçu (WhatsApp, LinkedIn…). Si les données manquent, la page part quand
  même : elle les demandera à l'API.
*/
const SITE = 'https://hermes-eliram.pages.dev' // l'adresse publique, à changer avec le nom de domaine
const TITLE = 'Hermès Kongo'

/* `path` vide : l'adresse est secrète, elle ne s'écrit nulle part dans la page. */
type Head = { title: string; description: string; path: string; image: string }

type Profile = Awaited<ReturnType<typeof findProfile>> | undefined
type Options = { head?: Head; status?: number; secret?: boolean }

/* `profile` : sur toutes les pages, pour les contacts, le CV et la disponibilité. */
async function page(c: Context<AppEnv>, profile: Profile, data: object | undefined, { head, status = 200, secret = false }: Options = {}) {
  const hidden = secret || !!profile?.preview
  // Une demande neuve : celle du navigateur peut réclamer « rien si inchangé ».
  const file = await c.env.ASSETS.fetch(new URL('/', c.req.url).href)
  const html = new Response(file.body as BodyInit | null, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
  html.headers.set('Cache-Control', hidden ? 'private, no-store' : 'public, max-age=0, must-revalidate')
  html.headers.set('X-Content-Type-Options', 'nosniff')
  html.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  if (hidden || status === 404) html.headers.set('X-Robots-Tag', 'noindex')

  const rewriter = new HTMLRewriter()
  if (data || profile) {
    // « < » ne doit jamais apparaître tel quel : un texte ne peut pas fermer la balise.
    const json = JSON.stringify({ ...data, profile }).replace(/</g, '\\u003c')
    rewriter.on('head', { element: (e) => void e.append(`<script type="application/json" id="data">${json}</script>`, { html: true }) })
  }
  if (head) {
    const set = (selector: string, attribute: string, value: string) => rewriter.on(selector, { element: (e) => void e.setAttribute(attribute, value) })
    rewriter.on('title', { element: (e) => void e.setInnerContent(head.title) })
    set('meta[name="description"]', 'content', head.description)
    if (head.path) {
      set('link[rel="canonical"]', 'href', SITE + head.path)
      set('meta[property="og:url"]', 'content', SITE + head.path)
    } else for (const selector of ['link[rel="canonical"]', 'meta[property="og:url"]']) rewriter.on(selector, { element: (e) => void e.remove() })
    set('meta[property="og:title"]', 'content', head.title)
    set('meta[property="og:description"]', 'content', head.description)
    if (head.image) {
      set('meta[property="og:image"]', 'content', SITE + head.image)
      set('meta[property="og:image:alt"]', 'content', head.title)
      for (const size of ['width', 'height']) rewriter.on(`meta[property="og:image:${size}"]`, { element: (e) => void e.remove() })
    }
  }
  return rewriter.transform(html as never) as unknown as Response
}

/* Les données, ou rien si tout est en panne. */
const orNothing = <T>(promise: Promise<T>) =>
  promise.catch((error) => {
    console.error(error)
    return undefined
  })

export const site = new Hono<AppEnv>()
  .use(trimTrailingSlash())
  .get('/', async (c) => {
    const [profile, projects, reviews] = await Promise.all([orNothing(findProfile(c)), orNothing(published(c.env)), orNothing(publishedReviews(c.env))])
    return page(c, profile, { projects: projects?.map(cardOf), reviews })
  })
  .get('/projets', (c) => c.redirect('/#work'))
  .get('/projets/:slug', async (c) => {
    const [profile, found] = await Promise.all([orNothing(findProfile(c)), orNothing(findPage(c, c.req.param('slug')))])
    if (found === undefined) return page(c, profile, undefined)
    if (!found) return page(c, profile, { project: null }, { status: 404, head: { title: `Projet introuvable — ${TITLE}`, description: '', path: '/', image: '' } })
    const { project, draft } = found
    return page(c, profile, found, {
      secret: draft,
      head: {
        title: `${project.name} — ${TITLE}`,
        description: project.pitch.replace(/\s+/g, ' '),
        path: `/projets/${project.slug}`,
        // Les aperçus de lien lisent mal le WebP : chaque image du dépôt a son double en JPEG.
        image: project.image.replace(/\.webp$/, '.jpg'),
      },
    })
  })
  .get('/avis', (c) => c.redirect('/#avis'))
  // Le lien envoyé à un client pour qu'il écrive son avis.
  .get('/avis/:token', async (c) => {
    const [profile, found] = await Promise.all([orNothing(findProfile(c)), orNothing(invitation(c.env, c.req.param('token')))])
    const en = found?.lang === 'en'
    return page(c, profile, found === undefined ? undefined : { invitation: found }, {
      secret: true,
      status: found === null ? 404 : 200,
      head: {
        title: `${en ? 'Your review' : 'Votre avis'} — ${TITLE}`,
        description: en ? 'A few sentences about our work together. It takes two minutes.' : 'Quelques phrases sur notre travail ensemble. Deux minutes suffisent.',
        path: '',
        image: '',
      },
    })
  })
  .get('/images/:name', async (c) => (await openFile(c.env, 'image', c.req.param('name'), 'public, max-age=31536000, immutable')) ?? c.text('Image introuvable.', 404))
  .get('/cv/:name', async (c) => {
    const lang = (Object.keys(CV) as CvLang[]).find((l) => CV[l] === c.req.path)
    const file = lang && (await orNothing(openCv(c.env, lang)))
    if (file) return file
    // Pas remplacé depuis /admin, ou illisible pour l'instant : celui du dépôt.
    if (lang === 'fr') return c.env.ASSETS.fetch(c.req.url) as unknown as Promise<Response>
    return c.text('CV introuvable.', 404)
  })
