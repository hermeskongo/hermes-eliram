import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { content } from '../content'
import { cv, HOME, NO_REVIEWS, PROJECT } from '../data'
import { useMedia } from '../hooks/useMedia'
import { toggleTheme, useDark } from '../motion/theme'
import Icon from '../ui/icons'
import { ease } from './Reveal'

const nav = content.nav.filter((n) => n.id !== 'avis' || !NO_REVIEWS)

function ThemeButton({ className, children }) {
  const dark = useDark()
  return (
    <button
      type="button"
      onClick={(e) => toggleTheme(e.currentTarget)}
      aria-label={dark ? 'Passer au thème clair' : 'Passer au thème sombre'}
      className={className}
    >
      <Icon name={dark ? 'sun' : 'moon'} className="h-[18px] w-[18px]" />
      {children}
    </button>
  )
}

/*
  Une pastille sombre, toujours flottante. Sur ordinateur, un fond clair glisse
  sous le lien survole, puis revient sur la section qu'on lit. Sur telephone et
  tablette, la pastille s'agrandit vers le bas pour montrer le menu.
*/
export default function Header() {
  const english = cv('en')
  const [active, setActive] = useState(PROJECT ? 'work' : null)
  const [hover, setHover] = useState(null)
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)
  const burgerRef = useRef(null)
  const wide = useMedia('(min-width: 1024px)')
  const marked = hover ?? active

  // La section qu'on lit : la derniere qui coupe le haut de l'ecran.
  useEffect(() => {
    const seen = new Map()
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => seen.set(e.target.id, e.isIntersecting))
        setActive(nav.map((n) => n.id).filter((id) => seen.get(id)).pop() ?? null)
      },
      { rootMargin: '-18% 0px -70% 0px' }
    )
    nav.forEach((n) => {
      const el = document.getElementById(n.id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (wide) setOpen(false)
  }, [wide])

  // Menu ouvert : Echap ou un clic a cote le ferme.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      burgerRef.current?.focus()
    }
    const onDown = (e) => !boxRef.current?.contains(e.target) && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-4 sm:pt-5 lg:pt-6">
      <div
        ref={boxRef}
        className="appear pointer-events-auto w-full max-w-[440px] overflow-hidden rounded-[26px] bg-night text-white shadow-[0_14px_34px_-14px_rgb(12_17_24/0.55)] ring-1 ring-white/[0.07] lg:w-auto lg:max-w-none"
        style={{ '--appear-y': '-14px' }}
      >
        <div className="flex h-[52px] items-center pl-5 pr-1.5">
          <a href={HOME || '#top'} onClick={() => setOpen(false)} aria-label={PROJECT ? 'Accueil' : 'Haut de page'} className="inline-flex h-11 items-center text-[17px] font-semibold tracking-[-0.02em]">
            HK<span aria-hidden="true" className="text-[#6FB8EC]">_</span>
          </a>

          <nav aria-label="Sections" className="ml-6 hidden lg:block" onMouseLeave={() => setHover(null)}>
            <ul className="flex items-center">
              {nav.map((n) => (
                <li key={n.id} className="relative">
                  {marked === n.id && (
                    <motion.span layoutId="nav-mark" aria-hidden="true" className="absolute inset-0 rounded-full bg-white/10" transition={{ duration: 0.35, ease }} />
                  )}
                  <a
                    href={`${HOME}#${n.id}`}
                    onMouseEnter={() => setHover(n.id)}
                    aria-current={active === n.id ? 'true' : undefined}
                    className={`relative flex h-9 items-center rounded-full px-3.5 text-sm leading-none transition-colors duration-200 hover:text-white ${active === n.id ? 'text-white' : 'text-white/65'}`}
                  >
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1 lg:ml-6">
            <ThemeButton className="hidden h-10 w-10 place-items-center rounded-full text-white/75 transition-colors duration-200 hover:bg-white/10 hover:text-white min-[350px]:grid" />
            <a href="#contact" onClick={() => setOpen(false)} className="flex h-10 items-center rounded-full bg-white px-[18px] text-sm font-medium leading-none text-coal transition-colors duration-200 hover:bg-white/85">
              Démarrer un projet
            </a>
            <button
              ref={burgerRef}
              type="button"
              aria-expanded={open}
              aria-controls="menu"
              aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
              onClick={() => setOpen((v) => !v)}
              className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.08] lg:hidden"
            >
              <span aria-hidden="true" className="relative block h-[7px] w-4">
                <span className={`absolute left-0 top-0 h-[1.5px] w-full bg-white transition-transform duration-300 ${open ? 'translate-y-[2.75px] rotate-45' : ''}`} />
                <span className={`absolute bottom-0 left-0 h-[1.5px] w-full bg-white transition-transform duration-300 ${open ? '-translate-y-[2.75px] -rotate-45' : ''}`} />
              </span>
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {open && (
            <motion.nav
              id="menu"
              aria-label="Menu"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.45, ease }}
              className="overflow-hidden lg:hidden"
            >
              <ul className="px-2 pb-3 pt-1">
                {nav.map((n) => (
                  <li key={n.id}>
                    <a href={`${HOME}#${n.id}`} onClick={() => setOpen(false)} className="flex h-12 items-center rounded-2xl px-3 text-[17px] text-white/85 active:bg-white/10">
                      {n.label}
                    </a>
                  </li>
                ))}
                <li className="min-[350px]:hidden">
                  <ThemeButton className="flex h-12 w-full items-center gap-3 rounded-2xl px-3 text-[17px] text-white/85">Changer de thème</ThemeButton>
                </li>
                <li className="mx-3 mt-2 border-t border-white/10 pt-2">
                  <a {...cv('fr')} className="flex h-11 items-center text-[15px] text-white/65">Télécharger mon CV</a>
                  {english && <a lang="en" {...english} className="flex h-11 items-center text-[15px] text-white/65">CV in English</a>}
                </li>
              </ul>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}
