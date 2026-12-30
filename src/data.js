import { useCallback, useEffect, useState } from 'react'

/* La page affichee : l'accueil, un projet (/projets/elgo), ou le lien d'un client
   pour ecrire son avis (/avis/…). */
const last = (path) => new RegExp(`^/${path}/([^/]+)/?$`).exec(location.pathname)?.[1] ?? null
export const PROJECT = last('projets')
export const INVITATION = last('avis')
export const HOME = PROJECT ? '/' : '' // devant une ancre de l'accueil
export const projectUrl = (p) => `/projets/${p.slug}`

/*
  Les donnees arrivent dans la page elle-meme (server/site.ts) : rien a attendre.
  Sinon (npm run dev, ou un souci passager), on les demande a l'API. `key` : la
  donnee voulue, chaque section de l'accueil a la sienne.
*/
const script = document.getElementById('data')
const page = script ? JSON.parse(script.textContent) : {}

export const NO_REVIEWS = !PROJECT && page.reviews?.length === 0 // tous masques : la section et son lien disparaissent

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
