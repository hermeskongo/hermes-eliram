import { useCallback, useEffect, useState } from 'react'
import { content } from './content'
import saved from './profile.json'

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
  Le profil (textes de l'accueil, chiffres, contacts, CV, disponibilite) s'ecrit dans
  /admin. Toutes les pages en ont besoin tout de suite : s'il n'est pas dans la page,
  main.jsx le demande avant d'afficher. Dernier recours, tout est en panne :
  profile.json, les textes du 30/12/2026.
*/
// Ces textes sont tapes a la main : la ponctuation francaise ne doit pas finir seule en
// debut de ligne.
const typeset = (p) => JSON.parse(JSON.stringify(p).replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'))
export let profile = typeset(page.profile ?? saved)
let blog = !!page.blog // il y a des articles a lire
export async function loadProfile() {
  const apercu = !HOME && new URLSearchParams(location.search).has('apercu') ? '?apercu' : ''
  const res = await Promise.race([fetch(`/api/profile${apercu}`), new Promise((_, fail) => setTimeout(fail, 3000))])
  if (!res.ok) return
  const fresh = await res.json()
  profile = typeset(fresh.profile)
  blog = fresh.blog
}
export const HAS_PROFILE = !!page.profile

const cvName = (lang) => `CV-Hermes-KONGO${lang === 'en' ? '-EN' : ''}.pdf`
export const cv = (lang) => profile.cv[lang] && { href: profile.cv[lang], download: cvName(lang) }

/* Les liens du menu et du pied de page. Une section vide n'a pas de lien. */
export function menu() {
  const noReviews = !HOME && page.reviews?.length === 0
  return content.nav
    .filter((n) => (n.id === 'avis' ? !noReviews : n.id === 'articles' ? blog : true))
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
