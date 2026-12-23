import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { content } from '../content'
import Section from '../components/Section'
import { useLenis } from '../motion/SmoothScroll'
import { chooseProject } from '../motion/contactDraft'
import { useMedia } from '../hooks/useScrub'

const ease = [0.16, 1, 0.3, 1]

/** Assombrit une couleur hexadecimale d'un facteur donne. */
function darken(hex, amount) {
  const n = parseInt(hex.slice(1), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - amount)))
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

function Badge({ p }) {
  if (!p.badge) return null
  const c = p.badgeColor || '#3fb950'
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.68rem] normal-case tracking-normal"
      style={{ backgroundColor: `${c}1a`, color: darken(c, 0.42), boxShadow: `inset 0 0 0 1px ${c}33` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: c }} />
      {p.badge}
    </span>
  )
}

/*
  Le visuel d'un projet. Sans image (Quackbox : pas de capture a montrer), une
  couverture typographique brune, avec le meme layoutId que l'image pour que
  l'ouverture de la fiche reste fluide.
*/
function Cover({ p, className, style, transition }) {
  if (p.image) {
    return (
      <motion.img layoutId={`img-${p.name}`} src={p.image} alt={`Aperçu — ${p.name}`} loading="lazy" style={style} transition={transition} className={className} />
    )
  }
  return (
    <motion.div
      layoutId={`img-${p.name}`}
      role="img"
      aria-label={`Aperçu — ${p.name}`}
      style={style}
      transition={transition}
      className={`${className} flex flex-col items-center justify-center gap-4 bg-cocoa text-center`}
    >
      <span className="font-display text-[clamp(2.4rem,7vw,5rem)] font-extrabold leading-none tracking-[-0.04em] text-sand">{p.name}</span>
      {p.badge && <span className="font-mono text-xs uppercase tracking-[0.2em] text-clay">{p.badge}</span>}
    </motion.div>
  )
}

function Links({ p, dark = false, onClose, limit, compact = false }) {
  const lenis = useLenis()
  const all = p.links?.length ? p.links : p.url ? [{ label: 'Voir le projet', url: p.url }] : []
  const links = limit ? all.slice(0, limit) : all
  if (!links.length) return null

  // Lien interne (ancre) : on ferme la fiche si elle est ouverte, puis on descend.
  const go = (e, id) => {
    e.preventDefault()
    onClose?.()
    setTimeout(() => {
      const el = document.getElementById(id)
      if (!el) return
      if (lenis) lenis.scrollTo(el, { offset: -80 })
      else el.scrollIntoView({ behavior: 'smooth' })
    }, onClose ? 700 : 0)
  }

  return (
    <div className="flex flex-wrap gap-2.5">
      {links.map((l) => (
        <a
          key={l.label}
          href={l.url}
          {...(l.internal ? { onClick: (e) => go(e, l.url.slice(1)) } : { target: '_blank', rel: 'noreferrer' })}
          {...(compact ? { 'aria-label': l.label, title: l.label } : {})}
          className={`group/l inline-flex min-h-[44px] items-center rounded-full font-mono text-xs uppercase tracking-[0.1em] ring-1 transition-colors duration-300 ${
            compact ? 'w-11 justify-center' : 'gap-2 px-4'
          } ${dark ? 'text-sand ring-sand/25 hover:bg-sand hover:text-cocoa' : 'text-ink ring-ink/15 hover:bg-ink hover:text-paper'}`}
        >
          {!compact && l.label}
          <span className="transition-transform duration-300 group-hover/l:-translate-y-0.5 group-hover/l:translate-x-0.5">
            {l.internal ? '↓' : '↗'}
          </span>
        </a>
      ))}
    </div>
  )
}

/*
  « Le même pour moi » : choisit dans le formulaire du contact le type de
  projet (`similar`) et le projet de reference, puis descend au contact. Dans
  la fiche ouverte, on la ferme d'abord.
*/
function SameButton({ p, dark = false, onClose }) {
  const lenis = useLenis()
  if (!p.similar) return null
  const onClick = (e) => {
    chooseProject(p.similar, p.name)
    if (!onClose) return // sur la carte, le lien #contact fait defiler tout seul
    e.preventDefault()
    onClose()
    setTimeout(() => {
      const el = document.getElementById('contact')
      if (!el) return
      if (lenis) lenis.scrollTo(el, { offset: -76 })
      else el.scrollIntoView({ behavior: 'smooth' })
    }, 700)
  }
  return (
    <a
      href="#contact"
      onClick={onClick}
      data-cursor="Choisir"
      className={`group/s inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full px-4 font-mono text-xs uppercase tracking-[0.1em] transition-colors duration-300 ${
        dark ? 'bg-clay text-cocoa hover:bg-sand' : 'bg-ember text-paper hover:bg-ember2'
      }`}
    >
      Le même pour moi
      <span aria-hidden="true" className="transition-transform duration-300 group-hover/s:rotate-45">↗</span>
    </a>
  )
}

/*
  Une carte de projet, dans la rangee horizontale. La couverture ouvre la fiche
  (elle grandit depuis sa place jusqu'au plein ecran, meme layoutId que la
  fiche) ; dessous : numero, annee, categorie, nom, texte court, tags, boutons.
*/
const CARD_TAGS = 4
// La carte vedette (`featured`) a une image en 2:1 au lieu de 3:2 : elle est
// 4/3 plus large pour la meme hauteur, et porte l'etiquette « Projet phare ».

function ProjectCard({ p, i, onOpen, open, onFocus, className = '' }) {
  const extra = (p.tags?.length || 0) - CARD_TAGS
  return (
    <article onFocus={onFocus} className={`flex shrink-0 flex-col ${className}`}>
      <button
        type="button"
        onClick={() => onOpen(i)}
        data-cursor="Ouvrir"
        aria-label={`Ouvrir la fiche — ${p.name}`}
        className={`group relative block w-full overflow-hidden rounded-[1.6rem] bg-paper2 ${p.featured ? 'aspect-[3/2] sm:aspect-[2/1]' : 'aspect-[3/2]'}`}
      >
        {!open && <Cover p={p} className="absolute inset-0 h-full w-full object-cover" />}
        <span className="absolute inset-0 bg-cocoa/0 transition-colors duration-500 group-hover:bg-cocoa/15" />
      </button>

      <div className="mt-5 flex flex-1 flex-col">
        <div className="flex items-baseline justify-between gap-4">
          <span className="font-display text-[clamp(2rem,3.2vw,2.8rem)] font-extrabold leading-none tracking-tight text-transparent [-webkit-text-stroke:1.5px_rgb(84,164,221)]">
            {String(i + 1).padStart(2, '0')}
          </span>
          <span className="font-mono text-xs tabular text-muted">{p.year}</span>
        </div>
        <div className="mt-3 flex min-h-[1.75rem] flex-wrap items-center gap-2.5 font-mono text-xs uppercase tracking-[0.14em] text-muted">
          {p.featured && <span className="rounded-full bg-ember px-2.5 py-0.5 text-paper">Projet phare</span>}
          {p.category}
          <Badge p={p} />
        </div>
        <h3 className="font-display mt-2 text-[clamp(1.6rem,2.4vw,2.2rem)] font-semibold leading-[1.04] tracking-[-0.03em] text-ink">{p.name}</h3>
        <p className="mt-3 line-clamp-3 min-h-[4.875em] text-pretty font-light leading-relaxed text-graphite [@media(max-height:780px)]:line-clamp-2 [@media(max-height:780px)]:min-h-[3.25em]">{p.pitch || p.blurb}</p>
        {p.tags?.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2 [@media(max-height:780px)]:hidden">
            {p.tags.slice(0, CARD_TAGS).map((t) => (
              <li key={t} className="rounded-full bg-paper2 px-3 py-1 font-mono text-[0.7rem] text-graphite ring-1 ring-line">
                {t}
              </li>
            ))}
            {extra > 0 && <li className="px-1 py-1 font-mono text-[0.7rem] text-muted">+{extra}</li>}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-5">
          <button
            type="button"
            onClick={() => onOpen(i)}
            className="group/d inline-flex min-h-[44px] items-center gap-2 rounded-full bg-ink px-5 font-mono text-xs uppercase tracking-[0.1em] text-paper transition-colors duration-300 hover:bg-ember"
          >
            Détails
            <span className="transition-transform duration-300 group-hover/d:translate-x-0.5">→</span>
          </button>
          <SameButton p={p} />
          <Links p={p} limit={1} compact={!!p.similar} />
        </div>
      </div>
    </article>
  )
}

/* La fiche ouverte : fond brun, l'image en grand (meme layoutId que la vignette). */
function Detail({ p, onClose }) {
  const lenis = useLenis()
  const closeRef = useRef(null)

  useEffect(() => {
    lenis?.stop()
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => {
      lenis?.start()
      document.documentElement.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [lenis, onClose])

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={p.name}
      className="fixed inset-0 z-[80] overflow-y-auto bg-cocoa text-sand"
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35, delay: 0.1 } }}
      transition={{ duration: 0.4 }}
    >
      <div className="mx-auto max-w-[1240px] px-6 pb-20 pt-6 sm:px-10">
        <div className="sticky top-0 z-10 -mx-6 flex items-center justify-between bg-cocoa/85 px-6 py-4 backdrop-blur sm:-mx-10 sm:px-10">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-sand/60">{p.category}</span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 font-mono text-xs uppercase tracking-[0.14em] ring-1 ring-sand/30 transition-colors hover:bg-sand hover:text-cocoa"
          >
            Fermer ✕
          </button>
        </div>

        <Cover p={p} className="mt-4 aspect-[3/2] w-full rounded-[1.6rem] object-cover" transition={{ duration: 0.8, ease }} />

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20, transition: { duration: 0.2 } }}
          transition={{ duration: 0.8, delay: 0.35, ease }}
          className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-12"
        >
          <div className="md:col-span-5">
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.14em] text-sand/60">
              {p.year}
              <Badge p={p} />
            </div>
            <h3 className="font-display mt-3 text-[clamp(2.6rem,6vw,4.6rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">{p.name}</h3>
          </div>
          <div className="md:col-span-7">
            <p className="text-pretty text-lg font-light leading-relaxed text-sand sm:text-xl">{p.pitch || p.blurb}</p>
            {p.pitch && (
              <>
                <h4 className="mt-8 font-mono text-xs uppercase tracking-[0.18em] text-sand/60">En détail</h4>
                <p className="mt-3 text-pretty font-light leading-relaxed text-sand/75">{p.blurb}</p>
              </>
            )}
            {p.participation && (
              <div className="mt-8 rounded-2xl bg-black/20 p-5 ring-1 ring-sand/10 sm:p-6">
                <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-clay">Ma participation</h4>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {[p.participation.role, p.participation.duration, p.participation.status].filter(Boolean).map((t) => (
                    <li key={t} className="rounded-full bg-sand/10 px-3 py-1 font-mono text-[0.7rem] text-sand ring-1 ring-sand/20">
                      {t}
                    </li>
                  ))}
                </ul>
                {p.participation.text && (
                  <p className="mt-4 text-pretty font-light leading-relaxed text-sand/85">{p.participation.text}</p>
                )}
              </div>
            )}
            {p.install && (
              <div className="mt-6 inline-flex items-center gap-2 rounded-lg bg-black/30 px-3 py-2 font-mono text-xs ring-1 ring-sand/10">
                <span className="select-none text-clay">$</span>
                <span className="select-all whitespace-pre">{p.install}</span>
              </div>
            )}
            {p.tags?.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {p.tags.map((t) => (
                  <li key={t} className="rounded-full px-3 py-1 font-mono text-[0.7rem] text-sand/80 ring-1 ring-sand/20">
                    {t}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8 flex flex-wrap gap-2.5">
              <SameButton p={p} dark onClose={onClose} />
              <Links p={p} dark onClose={onClose} />
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  )
}

function Arrow({ dir, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir < 0 ? 'Projet précédent' : 'Projet suivant'}
      className="grid h-11 w-11 place-items-center rounded-full font-mono text-base text-ink ring-1 ring-ink/25 transition-colors duration-300 hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-30"
    >
      <span aria-hidden="true">{dir < 0 ? '←' : '→'}</span>
    </button>
  )
}

/*
  Mode « balayage » (mobile, tablette, animations reduites) : une rangee a
  defilement horizontal natif avec accroche, sans rien d'epingle. Le doigt (ou
  la molette horizontale) la fait defiler ; des fleches rondes servent a la
  souris.
*/
function SwipeRow({ projects, open, onOpen }) {
  const trackRef = useRef(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const measure = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 })
  }, [])
  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [measure])

  const step = (dir) => {
    const el = trackRef.current
    const card = el?.querySelector('article')
    if (!el || !card) return
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 20), behavior: 'smooth' })
  }

  return (
    <div>
      <div
        ref={trackRef}
        onScroll={measure}
        tabIndex={0}
        role="region"
        aria-label="Projets, défilement horizontal"
        className="no-scrollbar -mx-6 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-6 px-6 pb-2 sm:-mx-10 sm:scroll-px-10 sm:px-10"
      >
        {projects.map((p, i) => (
          <ProjectCard key={p.name} p={p} i={i} onOpen={onOpen} open={open === i} className={p.featured ? 'w-[84%] snap-start sm:w-[72%] md:w-[60%]' : 'w-[84%] snap-start sm:w-[58%] md:w-[44%]'} />
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between gap-4">
        <span className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
          {projects.length} projets
        </span>
        <div className="flex gap-2.5">
          <Arrow dir={-1} disabled={edge.start} onClick={() => step(-1)} />
          <Arrow dir={1} disabled={edge.end} onClick={() => step(1)} />
        </div>
      </div>
    </div>
  )
}

/*
  Mode « epingle » (ordinateur) : la section se fige a l'ecran et le defilement
  vertical fait glisser la rangee de cartes vers la gauche. Une fois la derniere
  carte arrivee, la page reprend son cours. Le conteneur est plus haut que
  l'ecran de la distance a parcourir ; l'element colle (sticky) reste en place
  pendant ce temps.
*/
function PinnedRow({ projects, open, onOpen }) {
  const lenis = useLenis()
  const wrapRef = useRef(null)
  const trackRef = useRef(null)
  const [dist, setDist] = useState(0)
  const [current, setCurrent] = useState(0)
  const n = projects.length

  const { scrollYProgress } = useScroll({ target: wrapRef, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, [0, 1], [0, -dist])
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const k = Math.max(0, Math.min(n - 1, Math.round(v * (n - 1))))
    setCurrent((prev) => (prev === k ? prev : k))
  })

  // Distance a parcourir : largeur de la rangee moins celle de l'ecran.
  useLayoutEffect(() => {
    const el = trackRef.current
    if (!el) return
    const measure = () => setDist(Math.max(0, Math.round(el.scrollWidth - window.innerWidth)))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [n])

  // Le focus clavier sur une carte hors ecran : la rangee est coupee (overflow
  // clip), le navigateur ne peut pas la faire defiler. On descend nous-memes a
  // l'endroit ou cette carte est visible.
  const reveal = (i) => {
    const wrap = wrapRef.current
    if (!wrap || dist <= 0) return
    const top = wrap.getBoundingClientRect().top + window.scrollY
    const target = top + (i / Math.max(1, n - 1)) * dist
    if (lenis) lenis.scrollTo(target, { immediate: true })
    else window.scrollTo(0, target)
  }

  return (
    <div
      ref={wrapRef}
      className="relative ml-[calc(50%-50vw)] w-screen"
      style={{ height: `calc(100svh + ${dist}px)` }}
    >
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-x-clip pb-4 pt-[5.25rem]">
        <motion.div
          ref={trackRef}
          style={{ x }}
          className="flex w-max items-stretch gap-8 pl-[max(1.5rem,calc((100vw-1240px)/2+2.5rem))] pr-[max(1.5rem,calc((100vw-1240px)/2+2.5rem))] will-change-transform"
        >
          {projects.map((p, i) => (
            <ProjectCard
              key={p.name}
              p={p}
              i={i}
              onOpen={onOpen}
              open={open === i}
              onFocus={() => reveal(i)}
              className={
                p.featured ? 'w-[clamp(507px,min(53.3vw,80svh),800px)]' : 'w-[clamp(380px,min(40vw,60svh),600px)]'
              }
            />
          ))}
        </motion.div>

        {/* Repere : numero de la carte et progression. */}
        <div className="mx-auto mt-6 flex w-full max-w-[1240px] items-center gap-5 px-10 font-mono text-xs uppercase tracking-[0.18em] text-muted">
          <span className="tabular text-ink">
            {String(current + 1).padStart(2, '0')} <span className="text-muted">/ {String(n).padStart(2, '0')}</span>
          </span>
          <span aria-hidden="true" className="relative block h-px max-w-xs flex-1 bg-line">
            <motion.span className="absolute inset-0 origin-left bg-ember" style={{ scaleX: scrollYProgress }} />
          </span>
          <span aria-hidden="true">Faites défiler</span>
        </div>
      </div>
    </div>
  )
}

export default function Projects() {
  const { work } = content
  const [open, setOpen] = useState(null)
  const close = useRef(() => setOpen(null)).current
  const projects = work.projects
  const reduce = useReducedMotion()
  const pinned = useMedia('(min-width: 1024px) and (min-height: 600px)') && !reduce

  return (
    <Section id="work" kicker="Projets" lead={work.lead}>
      {pinned ? (
        <PinnedRow projects={projects} open={open} onOpen={setOpen} />
      ) : (
        <SwipeRow projects={projects} open={open} onOpen={setOpen} />
      )}
      <AnimatePresence>{open !== null && <Detail key="detail" p={projects[open]} onClose={close} />}</AnimatePresence>
    </Section>
  )
}
