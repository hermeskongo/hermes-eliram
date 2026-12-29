import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { closeProject, useOpenProject } from '../motion/projectSheet'
import { chooseProject } from '../motion/contactDraft'
import { HEADER_OFFSET, useLenis } from '../motion/SmoothScroll'
import Button from '../ui/Button'
import Icon from '../ui/icons'
import Cover from './Cover'
import { ease } from './Reveal'

export const linksOf = (p) => (p.links?.length ? p.links : p.url ? [{ label: 'Voir le projet', url: p.url }] : [])

const Tags = ({ items, tone = 'bg-muted' }) => (
  <ul className="flex flex-wrap gap-1.5">
    {items.map((t) => (
      <li key={t} className={`rounded-full px-3 py-1.5 text-[13px] leading-none ${tone}`}>{t}</li>
    ))}
  </ul>
)

/* La fiche d'un projet : une feuille qui monte, au-dessus de la page assombrie. */
function Sheet({ p, goAfter }) {
  const lenis = useLenis()
  const boxRef = useRef(null)
  const closeRef = useRef(null)

  useEffect(() => {
    const back = document.activeElement
    const root = document.documentElement
    const prev = root.style.overflow
    lenis?.stop()
    root.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (e) => {
      if (e.key === 'Escape') return closeProject()
      if (e.key !== 'Tab') return
      const items = boxRef.current.querySelectorAll('a[href], button')
      const edge = e.shiftKey ? items[0] : items[items.length - 1]
      if (document.activeElement !== edge) return
      e.preventDefault()
      ;(e.shiftKey ? items[items.length - 1] : items[0]).focus()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      root.style.overflow = prev
      lenis?.start()
      document.removeEventListener('keydown', onKey)
      back?.focus?.({ preventScroll: true })
    }
  }, [lenis])

  // Vers une section de la page : on ferme d'abord, on descend une fois la fiche partie.
  const goTo = (id) => (e) => {
    e.preventDefault()
    goAfter(id)
    closeProject()
  }
  const part = p.participation

  return (
    <motion.div
      className="fixed inset-0 z-[80] overflow-y-auto bg-black/50 dark:bg-black/70 px-2 pt-10 sm:px-6 sm:py-12"
      data-lenis-prevent
      onClick={(e) => e.target === e.currentTarget && closeProject()}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <motion.div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-label={p.name}
        initial={{ y: 60 }}
        animate={{ y: 0 }}
        exit={{ y: 40, transition: { duration: 0.3 } }}
        transition={{ duration: 0.55, ease }}
        className="relative mx-auto max-w-[920px] rounded-t-[28px] bg-page p-2.5 dark:ring-1 dark:ring-white/10 sm:rounded-[32px] sm:p-3"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={closeProject}
          aria-label="Fermer la fiche"
          className="absolute right-5 top-5 z-10 grid h-11 w-11 place-items-center rounded-full bg-night text-white transition-transform duration-200 hover:scale-105"
        >
          <Icon name="close" />
        </button>
        <Cover p={p} eager className="rounded-[20px] sm:rounded-[22px]" />

        <div className="px-4 pb-8 pt-8 sm:px-8 sm:pb-10">
          <p className="text-sm text-soft">{[p.category, p.year, p.badge].filter(Boolean).join(' · ')}</p>
          <h2 className="mt-2 text-[clamp(2rem,5vw,3rem)] font-medium leading-[1.06] tracking-[-0.035em]">{p.name}</h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed">{p.pitch}</p>
          <p className="mt-4 text-pretty leading-relaxed text-soft">{p.blurb}</p>

          {part && (
            <div className="mt-8 rounded-[22px] bg-muted p-5 sm:p-6">
              <h3 className="font-medium">Ma participation</h3>
              <div className="mt-3"><Tags tone="bg-card" items={[part.role, part.duration, part.status].filter(Boolean)} /></div>
              {part.text && <p className="mt-4 text-pretty text-[15px] leading-relaxed text-soft">{part.text}</p>}
            </div>
          )}
          {p.install && (
            <p className="mt-6 w-fit max-w-full overflow-x-auto rounded-xl bg-night px-4 py-3 font-mono text-[13px] text-white">
              <span className="select-none text-white/50">$ </span>
              <span className="select-all">{p.install}</span>
            </p>
          )}
          {p.tags?.length > 0 && <div className="mt-6"><Tags items={p.tags} /></div>}

          <div className="mt-8 flex flex-wrap gap-2">
            {p.similar && (
              <Button
                href="#contact"
                onClick={(e) => {
                  chooseProject(p.similar, p.name)
                  goTo('contact')(e)
                }}
              >
                Le même pour moi
              </Button>
            )}
            {linksOf(p).map((l) =>
              l.internal ? (
                <Button key={l.label} tone="muted" icon="down" href={l.url} onClick={goTo(l.url.slice(1))}>{l.label}</Button>
              ) : (
                <Button key={l.label} tone="muted" icon="out" href={l.url} target="_blank" rel="noreferrer">{l.label}</Button>
              )
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function ProjectSheet() {
  const p = useOpenProject()
  const lenis = useLenis()
  const target = useRef(null)

  // La page est figee tant que la fiche est la : on attend qu'elle soit demontee.
  const onGone = () => {
    const el = target.current && document.getElementById(target.current)
    target.current = null
    if (!el) return
    setTimeout(() => {
      if (lenis) lenis.scrollTo(el, { offset: HEADER_OFFSET, duration: 1.4 })
      else el.scrollIntoView()
    }, 60)
  }
  return (
    <AnimatePresence onExitComplete={onGone}>
      {p && <Sheet key={p.name} p={p} goAfter={(id) => (target.current = id)} />}
    </AnimatePresence>
  )
}
