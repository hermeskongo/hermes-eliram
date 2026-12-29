import { useEffect, useState } from 'react'

/* Le projet dont la fiche est ouverte. La section Projets l'ouvre, la fiche
   elle-meme est montee dans App, au-dessus de tout. */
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
