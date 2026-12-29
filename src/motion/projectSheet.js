import { useEffect, useState } from 'react'

/* La fiche d'un projet s'ouvre depuis l'accueil ou depuis la section Projets :
   ce relais garde le projet ouvert, la fiche elle-meme est montee dans App. */
let current = null
const listeners = new Set()

export function openProject(p) {
  current = p
  listeners.forEach((fn) => fn(p))
}
export const closeProject = () => openProject(null)

export function useOpenProject() {
  const [p, setP] = useState(current)
  useEffect(() => {
    listeners.add(setP)
    return () => listeners.delete(setP)
  }, [])
  return p
}
