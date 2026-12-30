import { useId, useLayoutEffect, useRef, useState } from 'react'
import { projectUrl } from '../data'
import MoreButton from './MoreButton'
import Icon from '../ui/icons'
import Star from '../ui/Star'

const LINES = 4 // lignes visibles avant « Voir plus »

function Stars({ n }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`Note : ${n} sur 5`}>
      {Array.from({ length: n }, (_, i) => (
        <Star key={i} className="h-4 w-4 fill-accent" />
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
        <blockquote ref={innerRef} cite={t.sourceUrl || undefined} lang={t.lang} className="whitespace-pre-line text-pretty text-base leading-relaxed text-soft">{t.quote}</blockquote>
        {m.overflow && <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-muted to-transparent transition-opacity duration-700 ${open ? 'opacity-0' : ''}`} />}
      </div>
      {m.overflow && <MoreButton open={open} onToggle={() => setOpen((v) => !v)} controls={id} label={`de l’avis de ${t.author}`} />}
    </div>
  )
}

const link = 'inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-accentink'

/* La carte d'un avis : sur l'accueil, sur la page de son projet, et en apercu dans
   l'espace prive. Sans titre choisi, l'avis se lit directement. */
export default function ReviewCard({ t, showProject = true }) {
  return (
    <>
      {t.pull && (
        <p lang={t.lang} className="mb-5 text-balance break-words text-[clamp(1.5rem,2.6vw,2rem)] font-medium leading-[1.2] tracking-[-0.03em]">
          {t.lang === 'en' ? `“${t.pull}”` : `« ${t.pull} »`}
        </p>
      )}
      <div className="flex-1"><Quote t={t} /></div>
      <footer className="mt-8 flex items-center gap-3">
        <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card text-sm font-medium text-accentink">
          {t.author.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 break-words">
          <span className="block font-medium">{t.company ? `${t.author} (${t.company})` : t.author}</span>
          {t.detail && <span className="block text-sm text-soft">{t.detail}</span>}
        </span>
        {t.rating > 0 && <Stars n={t.rating} />}
      </footer>
      {((showProject && t.project) || t.sourceUrl) && (
        <p className="mt-2 flex flex-wrap gap-x-6">
          {showProject && t.project && <a href={projectUrl(t.project)} className={link}>Voir le projet <Icon name="arrow" className="h-3.5 w-3.5" /></a>}
          {t.sourceUrl && <a href={t.sourceUrl} target="_blank" rel="noreferrer" className={link}>{t.sourceLabel || 'Voir l’original'} <Icon name="out" className="h-3.5 w-3.5" /></a>}
        </p>
      )}
    </>
  )
}
