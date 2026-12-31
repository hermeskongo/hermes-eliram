import { useCallback, useEffect, useState } from 'react'
import { content } from './content'
import savedProfile from './profile.json'
import savedSections from './sections.json'

/* La page affichee : l'accueil, un projet (/projets/elgo), les articles (/articles), l'un
   d'eux (/articles/…), ou le lien d'un client pour ecrire son avis (/avis/…). */
const last = (path) => new RegExp(`^/${path}/([^/]+)/?$`).exec(location.pathname)?.[1] ?? null
export const PROJECT = last('projets')
export const INVITATION = last('avis')
export const ARTICLE = last('articles')
export const ARTICLES = /^\/articles\/?$/.test(location.pathname)
export const HOME = PROJECT || ARTICLE || ARTICLES ? '/' : '' // devant une ancre de l'accueil
export const projectUrl = (p) => `/projets/${p.slug}`
export const articleUrl = (a) => `/articles/${a.slug}`

/*
  Les donnees arrivent dans la page elle-meme (server/site.ts) : rien a attendre.
  Sinon (npm run dev, ou un souci passager), on les demande a l'API. `key` : la
  donnee voulue, chaque section de l'accueil a la sienne.
*/
const script = document.getElementById('data')
const page = script ? JSON.parse(script.textContent) : {}

/*
  Le profil (textes de l'accueil, chiffres, contacts, CV, disponibilite) et les sections
  (services, parcours, outils) s'ecrivent dans /admin. Toutes les pages en ont besoin tout
  de suite : s'ils ne sont pas dans la page, main.jsx les demande avant d'afficher.
  Dernier recours, tout est en panne : profile.json et sections.json, les textes du
  30/12/2026.
*/
// Ces textes sont tapes a la main : la ponctuation francaise ne doit pas finir seule en
// debut de ligne.
const typeset = (p) => JSON.parse(JSON.stringify(p).replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'))
export let profile, sections
export let preview // les modifications qu'on regarde avant de les publier : 'profil', 'services'…
let blog // il y a des articles a lire
function take(from) {
  profile = typeset(from.profile ?? savedProfile)
  sections = typeset(from.sections ?? savedSections)
  preview = from.preview
  blog = !!from.blog
}
take(page)
export async function loadCommon() {
  const asked = !HOME && new URLSearchParams(location.search).get('apercu')
  const query = typeof asked === 'string' ? `?apercu=${encodeURIComponent(asked)}` : ''
  const res = await Promise.race([fetch(`/api/common${query}`), new Promise((_, fail) => setTimeout(fail, 3000))])
  if (res.ok) take(await res.json())
}
export const HAS_COMMON = !!page.profile && !!page.sections

const cvName = (lang) => `CV-Hermes-KONGO${lang === 'en' ? '-EN' : ''}.pdf`
export const cv = (lang) => profile.cv[lang] && { href: profile.cv[lang], download: cvName(lang) }

/* Les liens du menu et du pied de page. Une section vide n'a pas de lien. */
export function menu() {
  const empty = {
    avis: !HOME && page.reviews?.length === 0,
    services: !sections.services.tabs.length,
    expertise: !sections.outils.rows.length,
    parcours: !sections.parcours.steps.length,
    articles: !blog,
  }
  return content.nav
    .filter((n) => !empty[n.id])
    .map((n) => ({ ...n, href: HOME && n.id === 'articles' ? '/articles' : `${HOME}#${n.id}` }))
}

export function useData(url, key) {
  const given = key in page ? page : null
  const [state, setState] = useState({ data: given, error: false })
  const load = useCallback(async () => {
    setState({ data: null, error: false })
    try {
      const res = await fetch(url)
      if (res.status !== 404 && !res.ok) throw new Error(res.status)
      const data = await res.json()
      setState({ data: res.ok ? data : { [key]: null }, error: false })
    } catch {
      setState({ data: null, error: true })
    }
  }, [url, key])
  useEffect(() => {
    if (!given) load()
  }, [given, load])
  return { ...state, retry: load }
}
