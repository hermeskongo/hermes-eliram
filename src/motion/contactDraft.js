import { useEffect, useState } from 'react'

/*
  Le type de projet choisi ailleurs dans la page (une carte de services, le
  bandeau « Intégrer votre équipe ») arrive ici, puis le formulaire du contact
  le reprend. Le lien de la carte pointe vers #contact : le defilement se fait
  tout seul, ce relais ne fait que transmettre le choix.
*/
let current = ''
const listeners = new Set()

export function chooseProject(type) {
  current = type
  listeners.forEach((fn) => fn(type))
}

export function useChosenProject() {
  const [type, setType] = useState(current)
  useEffect(() => {
    listeners.add(setType)
    return () => listeners.delete(setType)
  }, [])
  return type
}
