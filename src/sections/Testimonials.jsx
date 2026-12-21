import { useCallback, useEffect, useRef, useState } from 'react'
import { content } from '../content'
import Section from '../components/Section'
import Reveal from '../components/Reveal'

/*
  Les avis clients, traites comme des citations d'article : la phrase forte
  prend la place du titre de section, les avis se lisent dessous, cote a cote.
  Chaque avis est une carte ; la rangee defile a l'horizontale (defilement
  natif avec accroche, fleches rondes quand il y a plus d'avis que de place).
  Avec deux avis, tout tient a l'ecran sur ordinateur ; les suivants
  s'ajoutent a droite sans rien changer. Fond vert olive : il fait respirer la
  page entre le papier et le sable, et laisse l'orange des etoiles chanter.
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

function Card({ t }) {
  return (
    <article className="flex h-full flex-col rounded-[1.6rem] bg-sand/[0.06] p-6 ring-1 ring-sand/15 sm:p-8">
      {t.rating && (
        <div className="flex items-center gap-3">
          <Stars n={t.rating} />
          <span className="font-mono text-sm tabular text-sand/60">{t.rating.toFixed(1)} / 5</span>
        </div>
      )}
      <div className={`flex-1 ${t.rating ? 'mt-6' : ''}`}>
        <blockquote
          cite={t.source?.url}
          lang={t.lang}
          className="text-pretty border-l-2 border-clay pl-5 text-base font-light leading-relaxed text-sand/85 sm:text-lg"
        >
          {t.quote}
        </blockquote>
      </div>
      <footer className="mt-8 border-t border-sand/15 pt-6">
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
    <Section id="avis" kicker={t.kicker} lead={`« ${t.pull} »`} tone="olive">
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
