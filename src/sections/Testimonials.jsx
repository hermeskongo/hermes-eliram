import { useId, useLayoutEffect, useRef, useState } from 'react'
import { content } from '../content'
import Section from '../components/Section'
import Reveal from '../components/Reveal'
import MoreButton from '../components/MoreButton'
import Icon from '../ui/icons'

const LINES = 4 // lignes visibles avant « Voir plus »

function Stars({ n }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`Note : ${n} sur 5`}>
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-accent">
          <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.7 1.2 6.7L12 17.7 6.1 20.9l1.2-6.7-4.8-4.7 6.6-.9z" />
        </svg>
      ))}
    </span>
  )
}

/* L'avis replie sur quatre lignes. Le texte complet reste dans la page : on le
   masque par la hauteur. Le bouton n'existe que si l'avis depasse vraiment. */
function Quote({ t }) {
  const innerRef = useRef(null)
  const id = useId()
  const [open, setOpen] = useState(false)
  const [m, setM] = useState({ clamp: 0, full: 0, overflow: false })

  useLayoutEffect(() => {
    const el = innerRef.current
    const measure = () => {
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 26
      const clamp = Math.round(lh * LINES)
      const full = el.offsetHeight
      const next = { clamp, full, overflow: full > clamp + lh }
      setM((p) => (p.clamp === next.clamp && p.full === next.full && p.overflow === next.overflow ? p : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div>
      <div id={id} style={{ height: m.overflow ? (open ? m.full : m.clamp) : 'auto' }} className="relative overflow-hidden transition-[height] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none">
        <blockquote ref={innerRef} cite={t.source?.url} lang={t.lang} className="text-pretty text-base leading-relaxed text-soft">{t.quote}</blockquote>
        {m.overflow && <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-muted to-transparent transition-opacity duration-700 ${open ? 'opacity-0' : ''}`} />}
      </div>
      {m.overflow && <MoreButton open={open} onToggle={() => setOpen((v) => !v)} controls={id} label={`de l’avis de ${t.author}`} />}
    </div>
  )
}

export default function Testimonials() {
  const { testimonials: t } = content
  return (
    <Section id="avis" title={t.lead} text={t.text}>
      <ul className="mt-14 grid gap-4 sm:mt-16 md:grid-cols-2 lg:gap-5">
        {t.items.map((item, i) => (
          <Reveal as="li" key={item.author} delay={(i % 2) * 0.08} className="flex flex-col rounded-[28px] bg-muted p-6 sm:p-9">
            <p lang={item.lang} className="text-balance text-[clamp(1.5rem,2.6vw,2rem)] font-medium leading-[1.2] tracking-[-0.03em]">
              {item.lang === 'en' ? `“${item.pull}”` : `« ${item.pull} »`}
            </p>
            <div className="mt-5 flex-1"><Quote t={item} /></div>
            <footer className="mt-8 flex items-center gap-3">
              <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-sm font-medium text-accentink">
                {item.author.split(' ').slice(0, 2).map((w) => w[0]).join('')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{item.author}</span>
                <span className="block text-sm text-soft">{item.meta}</span>
              </span>
              {item.rating && <Stars n={item.rating} />}
            </footer>
            {item.source && (
              <a href={item.source.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-[44px] w-fit items-center gap-1.5 text-sm font-medium text-accentink">
                {item.source.label} <Icon name="out" className="h-3.5 w-3.5" />
              </a>
            )}
          </Reveal>
        ))}
      </ul>
    </Section>
  )
}
