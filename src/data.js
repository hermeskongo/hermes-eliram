import { useCallback, useEffect, useState } from 'react'

/* La page affichee : l'accueil, ou un projet (/projets/elgo). */
export const PROJECT = /^\/projets\/([^/]+)\/?$/.exec(location.pathname)?.[1] ?? null
export const HOME = PROJECT ? '/' : '' // devant une ancre de l'accueil
export const projectUrl = (p) => `/projets/${p.slug}`

/*
  Les donnees arrivent dans la page elle-meme (server/site.ts) : rien a attendre.
  Sinon (npm run dev, ou un souci passager), on les demande a l'API.
*/
const script = document.getElementById('data')
const given = script ? JSON.parse(script.textContent) : null

export function useData(url) {
  const [state, setState] = useState({ data: given, error: false })
  const load = useCallback(async () => {
    setState({ data: null, error: false })
    try {
      const res = await fetch(url)
      if (res.status !== 404 && !res.ok) throw new Error(res.status)
      const data = await res.json()
      setState({ data: res.ok ? data : { project: null }, error: false })
    } catch {
      setState({ data: null, error: true })
    }
  }, [url])
  useEffect(() => {
    if (!given) load()
  }, [load])
  return { ...state, retry: load }
}
