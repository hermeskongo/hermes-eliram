import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { sections } from '../data'
import Reveal, { ease } from '../components/Reveal'
import { Wrap, h2 } from '../components/Section'
import Icon from '../ui/icons'

function Step({ s, open, onToggle, id }) {
  const reduce = useReducedMotion()
  return (
    <div className="rounded-[24px] bg-muted">
      <h3>
        <button type="button" id={`${id}-b`} aria-expanded={open} aria-controls={`${id}-p`} onClick={onToggle} className="flex min-h-[64px] w-full items-center gap-4 rounded-[24px] py-3 pl-5 pr-3 text-left sm:pl-7">
          <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-6">
            <span className="block shrink-0 text-sm text-soft sm:w-24">{s.period}</span>
            <span className="block text-[17px] font-medium leading-snug tracking-[-0.01em]">{s.title}</span>
          </span>
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors duration-300 ${open ? 'bg-ink text-onink' : 'bg-card text-ink'}`}>
            <Icon name="plus" className={`h-4 w-4 transition-transform duration-300 ${open ? 'rotate-45' : ''}`} />
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`${id}-p`}
            role="region"
            aria-labelledby={`${id}-b`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.45, ease }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-6 sm:pl-[9.25rem] sm:pr-14">
              <p className="text-pretty leading-relaxed text-soft">{s.text}</p>
              {s.tags.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {s.tags.map((t) => <li key={t} className="rounded-full bg-card px-3 py-1.5 text-[13px] leading-none">{t}</li>)}
                </ul>
              )}
              {s.linkUrl && (
                <a href={s.linkUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-accentink">
                  {s.linkLabel} <Icon name="out" className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* Le parcours, du plus recent au plus ancien : une etape ouverte a la fois. */
export default function Parcours() {
  const { title, text, steps } = sections.parcours
  const [open, setOpen] = useState(0)
  if (!steps.length) return null
  return (
    <section id="parcours" className="scroll-mt-28 pb-24 sm:pb-32">
      <Wrap className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <Reveal>
          <h2 className={h2}>{title}</h2>
          {text && <p className="mt-5 max-w-[340px] text-pretty text-[17px] leading-relaxed text-soft">{text}</p>}
        </Reveal>
        <Reveal as="ol" delay={0.08} amount={0.1} className="flex flex-col gap-2">
          {steps.map((s, i) => (
            <li key={i}><Step s={s} id={`etape-${i}`} open={open === i} onToggle={() => setOpen(open === i ? -1 : i)} /></li>
          ))}
        </Reveal>
      </Wrap>
    </section>
  )
}
