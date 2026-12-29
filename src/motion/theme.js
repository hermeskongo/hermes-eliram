import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

/*
  Theme clair ou sombre. Sans choix, on suit le reglage de l'appareil ; un clic
  sur le bouton fixe le choix pour les visites suivantes. La classe `dark` est
  posee des le chargement par un petit script dans index.html (pas d'eclair blanc).
*/
const root = document.documentElement
const system = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set()
const saved = () => {
  try {
    return localStorage.getItem('theme')
  } catch {
    return null // navigation privee : le choix ne vaut que pour cette visite
  }
}
let touched = !!saved()
// Le theme demande : la transition l'applique un instant plus tard, un second clic
// rapide doit partir de celui-ci et non de ce qui est encore affiche.
let wanted = root.classList.contains('dark')

function apply(dark) {
  wanted = dark
  root.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]').content = dark ? '#090b0f' : '#ffffff'
  listeners.forEach((fn) => fn())
}
system.addEventListener('change', (e) => !touched && apply(e.matches))

export const useDark = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    () => root.classList.contains('dark')
  )

/* Le nouveau theme se devoile en cercle depuis le bouton. Navigateur sans
   transitions de vue, ou « animations reduites » : le changement est immediat. */
export function toggleTheme(button) {
  const dark = !wanted
  wanted = dark
  touched = true
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  } catch {
    /* rien a garder */
  }
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return apply(dark)

  const r = button.getBoundingClientRect()
  const x = r.left + r.width / 2
  const y = r.top + r.height / 2
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const t = document.startViewTransition(() => flushSync(() => apply(wanted)))

  // Pendant l'animation, le navigateur envoie les clics a la page entiere et non
  // au bouton : on reconnait nous-memes un second clic a sa position.
  const again = (e) => {
    if (button.contains(e.target)) return
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) toggleTheme(button)
  }
  document.addEventListener('click', again)
  t.finished.finally(() => document.removeEventListener('click', again))

  t.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(0.45, 0, 0.15, 1)', pseudoElement: '::view-transition-new(root)' }
      )
    )
    .catch(() => {}) // transition interrompue par un second clic : le theme est deja bon
}
