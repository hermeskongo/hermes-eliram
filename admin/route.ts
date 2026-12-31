import { useEffect, useState } from 'react'

/*
  L'écran affiché est dans l'adresse : #12 (une demande), #projets, #projets/3, #avis/2, #articles/4,
  #profil, #services, #parcours, #outils.
  Le bouton retour du téléphone referme donc la fiche ouverte, et recharger la
  page la garde.
*/
export type Route = { section: 'demandes' | 'projets' | 'avis' | 'articles' | 'services' | 'parcours' | 'outils' | 'profil'; id: number | null }

function parse(hash: string): Route {
  const [, section, id] = /^#(projets|avis|articles|services|parcours|outils|profil)?\/?(\d{1,15})?$/.exec(hash) ?? []
  return { section: (section as Route['section'] | undefined) ?? 'demandes', id: Number(id) || null }
}

/* Une fiche en cours de modification peut demander avant de laisser partir. */
let mayLeave: (() => boolean) | null = null
export const askBeforeLeaving = (ask: (() => boolean) | null) => void (mayLeave = ask)

/* Partir avec des modifications non enregistrées : on demande. */
export function useLeaveGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    askBeforeLeaving(() => confirm('Quitter sans enregistrer vos modifications ?'))
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', onUnload)
    return () => {
      askBeforeLeaving(null)
      removeEventListener('beforeunload', onUnload)
    }
  }, [dirty])
}

export function useRoute(): Route {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const onChange = () => {
      if (location.hash === hash) return
      if (mayLeave && !mayLeave()) return history.pushState(null, '', hash || location.pathname)
      setHash(location.hash)
    }
    addEventListener('hashchange', onChange)
    return () => removeEventListener('hashchange', onChange)
  }, [hash])
  return parse(hash)
}

/* Change d'écran sans ajouter d'étape au bouton retour. */
export function replaceRoute(hash: string) {
  history.replaceState(null, '', hash)
  dispatchEvent(new HashChangeEvent('hashchange')) // replaceState ne prévient personne
}
