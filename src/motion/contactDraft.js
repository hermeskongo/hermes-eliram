import { useEffect, useState } from 'react'

/*
  Le choix fait ailleurs dans la page arrive ici, puis le formulaire du contact
  le reprend : une carte de services ou le bandeau « Intégrer votre équipe »
  donnent un type de projet ; le bouton « Le même pour moi » d'un projet donne
  en plus le projet de reference. Le lien pointe vers #contact : le defilement
  se fait tout seul, ce relais ne fait que transmettre le choix.
*/
let current = null
let n = 0
const listeners = new Set()

export function chooseProject(type, ref = '') {
  current = { type, ref, n: ++n } // `n` : deux clics de suite comptent tous les deux
  listeners.forEach((fn) => fn(current))
}

export function useChosenProject() {
  const [choice, setChoice] = useState(current)
  useEffect(() => {
    listeners.add(setChoice)
    return () => listeners.delete(setChoice)
  }, [])
  return choice
}
