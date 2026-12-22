import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { content } from '../content'
import Section from '../components/Section'
import Reveal from '../components/Reveal'

/*
  Les avis clients, traites comme des citations d'article : chaque carte porte
  en titre une phrase forte de l'avis (`pull`), puis l'avis lui-meme, replie,
  et l'auteur. Les cartes se lisent cote a cote ; la rangee defile a
  l'horizontale (defilement natif avec accroche, fleches rondes quand il y a
  plus d'avis que de place). Avec deux avis, tout tient a l'ecran sur
  ordinateur ; les suivants s'ajoutent a droite sans rien changer. Fond vert
  olive : il fait respirer la page entre le papier et le sable, et laisse
  l'orange des etoiles chanter.
*/

function Stars({ n }) {
  return (
    <span className="flex items-center gap-1" role="img" aria-label={`Note : ${n} sur 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5 fill-clay">
          <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.7 1.2 6.7L12 17.7 6.1 20.9l1.2-6.7-4.8-4.7 6.6-.9z" />
        </svg>
      ))}
    </span>
  )
}

// Nombre de lignes visibles avant « Voir plus ». On compte des lignes et non des
// caracteres : une ligne fait ~60 caracteres sur ordinateur et ~25 sur mobile,
// quatre lignes donnent donc la meme carte partout.
const LINES = 4

/*
  La citation, repliee sur quatre lignes. Le texte complet reste dans la page
  (lecteurs d'ecran, copier-coller) : on ne le coupe pas, on le masque par la
  hauteur. Le passage de l'un a l'autre est une simple transition de hauteur,
  avec un voile qui s'efface en bas ; rien ne saute. Le bouton n'existe que si
  la citation depasse vraiment.
*/
function Quote({ t }) {
  const innerRef = useRef(null)
  const id = useId()
  const [open, setOpen] = useState(false)
  const [m, setM] = useState({ clamp: 0, full: 0, overflow: false })

  useLayoutEffect(() => {
    const el = innerRef.current
    if (!el) return
    const measure = () => {
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 26
      const clamp = Math.round(lh * LINES)
      const full = el.offsetHeight
      // Une seule ligne cachee ne vaut pas un bouton : on exige plus d'une ligne de reste.
      const next = { clamp, full, overflow: full > clamp + lh }
      setM((p) => (p.clamp === next.clamp && p.full === next.full && p.overflow === next.overflow ? p : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const height = m.overflow ? (open ? m.full : m.clamp) : 'auto'

  return (
    <div>
      <div
        id={id}
        style={{ height }}
        className="relative overflow-hidden transition-[height] duration-[700ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
      >
        <blockquote
          ref={innerRef}
          cite={t.source?.url}
          lang={t.lang}
          className="text-pretty border-l-2 border-clay pl-5 text-base font-light leading-relaxed text-sand/85 sm:text-lg"
        >
          {t.quote}
        </blockquote>
        {m.overflow && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-olive2 to-transparent transition-opacity duration-[700ms] ease-out motion-reduce:transition-none ${
              open ? 'opacity-0' : 'opacity-100'
            }`}
          />
        )}
      </div>
      {m.overflow && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={id}
          className="group/t mt-3 inline-flex min-h-[44px] items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-clay transition-colors duration-200 hover:text-sand"
        >
          {open ? 'Voir moins' : 'Voir plus'}
          <svg
            viewBox="0 0 12 12"
            aria-hidden="true"
            className={`h-3 w-3 fill-none stroke-current transition-transform duration-500 ease-out motion-reduce:transition-none ${
              open ? 'rotate-180' : ''
            }`}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 4.5l4 4 4-4" />
          </svg>
        </button>
      )}
    </div>
  )
}

function Card({ t }) {
  return (
    <article className="flex h-full flex-col rounded-[1.6rem] bg-olive2 p-6 ring-1 ring-sand/15 sm:p-8">
      {t.pull && (
        <h3
          lang={t.lang}
          className="text-balance font-display text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-[1.1] tracking-[-0.02em] text-sand sm:min-h-[2.2em]"
        >
          « {t.pull} »
        </h3>
      )}
      <div className={`flex-1 ${t.pull ? 'mt-5' : ''}`}>
        <Quote t={t} />
      </div>
      <footer className="mt-8 border-t border-sand/15 pt-6">
        {t.rating && (
          <div className="mb-4 flex items-center gap-3">
            <Stars n={t.rating} />
            <span className="font-mono text-sm tabular text-sand/60">{t.rating.toFixed(1)} / 5</span>
          </div>
        )}
        <p className="font-display text-xl font-semibold tracking-tight text-sand">{t.author}</p>
        <p className="mt-1.5 font-mono text-xs uppercase tracking-[0.14em] text-sand/60">{t.meta}</p>
        {t.source && (
          <a
            href={t.source.url}
            target="_blank"
            rel="noreferrer"
            className="group -my-3 mt-3 inline-flex min-h-[44px] items-center gap-1.5 py-3 font-mono text-sm text-clay underline decoration-clay/40 underline-offset-4 transition-colors duration-200 hover:decoration-clay"
          >
            {t.source.label}
            <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5">
              ↗
            </span>
          </a>
        )}
      </footer>
    </article>
  )
}

function Arrow({ dir, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir < 0 ? 'Avis précédent' : 'Avis suivant'}
      className="grid h-11 w-11 place-items-center rounded-full font-mono text-base text-sand ring-1 ring-sand/30 transition-colors duration-300 hover:bg-sand hover:text-olive disabled:pointer-events-none disabled:opacity-30"
    >
      <span aria-hidden="true">{dir < 0 ? '←' : '→'}</span>
    </button>
  )
}

export default function Testimonials() {
  const { testimonials: t } = content
  const trackRef = useRef(null)
  const [edge, setEdge] = useState({ start: true, end: true })

  // Les fleches n'existent que si la rangee depasse de l'ecran.
  const measure = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    setEdge({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    })
  }, [])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [measure, t])

  if (!t?.items?.length) return null

  const scrollByCard = (dir) => {
    const el = trackRef.current
    const card = el?.querySelector('li')
    if (!el || !card) return
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 20), behavior: 'smooth' })
  }
  const scrollable = !(edge.start && edge.end)

  return (
    <Section id="avis" kicker={t.kicker} lead={t.lead} tone="olive">
      <Reveal soft>
        <ul
          ref={trackRef}
          onScroll={measure}
          tabIndex={0}
          aria-label="Avis clients, défilement horizontal"
          className="no-scrollbar -mx-6 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-6 px-6 pb-2 sm:-mx-10 sm:scroll-px-10 sm:px-10"
        >
          {t.items.map((item, i) => (
            <li
              key={`${item.author}-${i}`}
              className={`shrink-0 snap-start ${
                t.items.length === 1 ? 'w-full' : 'w-[86%] sm:w-[calc((100%-1.25rem)/2)]'
              }`}
            >
              <Card t={item} />
            </li>
          ))}
        </ul>
      </Reveal>

      {scrollable && (
        <div className="mt-6 flex justify-end gap-2.5">
          <Arrow dir={-1} disabled={edge.start} onClick={() => scrollByCard(-1)} />
          <Arrow dir={1} disabled={edge.end} onClick={() => scrollByCard(1)} />
        </div>
      )}
    </Section>
  )
}
