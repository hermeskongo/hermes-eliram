import { useEffect, useRef, useState } from 'react'
import { useInView } from 'framer-motion'
import { content } from '../content'
import Reveal from '../components/Reveal'
import { Wrap, h2 } from '../components/Section'

/* Compte de 0 a la valeur, une fois. Les lecteurs d'ecran lisent la vraie valeur. */
function Count({ value, prefix = '', suffix = '' }) {
  const ref = useRef(null)
  const seen = useInView(ref, { once: true, margin: '-40px' })
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!seen) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(value)
    let raf
    const start = performance.now()
    const step = (t) => {
      const p = Math.min(1, Math.max(0, (t - start) / 1600))
      setN(Math.round((1 - Math.pow(1 - p, 4)) * value))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [seen, value])
  const show = (v) => `${prefix}${v.toLocaleString('fr-FR').replace(/\s/g, '\u00a0')}${suffix}`
  return (
    <span ref={ref} className="block text-[clamp(2.5rem,5vw,3.5rem)] font-medium leading-none tracking-[-0.04em] tabular-nums">
      <span className="sr-only">{show(value)}</span>
      <span aria-hidden="true">{show(n)}</span>
    </span>
  )
}

export default function Numbers() {
  const { statsTitle, statsText, stats } = content.identity
  return (
    <section aria-label="Chiffres" className="pb-24 sm:pb-32">
      <Wrap>
        <Reveal className="grid gap-12 rounded-[32px] bg-night px-6 py-12 text-white sm:px-12 sm:py-16 lg:grid-cols-[5fr_6fr]">
          <div>
            <h2 className={h2}>{statsTitle}</h2>
            <p className="mt-5 max-w-[380px] text-pretty text-[17px] leading-relaxed text-white/65">{statsText}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-10">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse justify-end">
                <dt className="mt-3 max-w-[210px] text-pretty text-[15px] leading-snug text-white/65">{s.label}</dt>
                <dd><Count {...s} /></dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </Wrap>
    </section>
  )
}
