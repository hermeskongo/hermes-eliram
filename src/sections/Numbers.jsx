import { useEffect, useRef, useState } from 'react'
import { useInView } from 'framer-motion'
import { profile, useData } from '../data'
import Reveal from '../components/Reveal'
import { Wrap, h2 } from '../components/Section'

/*
  « 5/5 », « 2ᵉ », « 1 800+ » : le premier nombre compte depuis 0, une fois, et finit
  sur le texte exact. Un nombre a virgule s'affiche sans compter. Les lecteurs
  d'ecran lisent la vraie valeur.
*/
function Count({ text }) {
  const [, before, digits, after] = /^(\D*)(\d+(?:\s\d{3})*)(?!\d|[.,]\d)(.*)$/.exec(text) ?? []
  const goal = digits ? Number(digits.replace(/\s/g, '')) : 0
  const ref = useRef(null)
  const seen = useInView(ref, { once: true, margin: '-40px' })
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!seen) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(goal)
    let raf
    const start = performance.now()
    const step = (t) => {
      const p = Math.min(1, Math.max(0, (t - start) / 1600))
      setN(Math.round((1 - Math.pow(1 - p, 4)) * goal))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [seen, goal])
  const exact = text.replace(/\s/g, '\u00a0')
  return (
    <span ref={ref} className={`flex h-[clamp(2.5rem,5vw,3.5rem)] items-end whitespace-nowrap font-medium leading-none tracking-[-0.04em] tabular-nums ${text.length > 5 ? 'text-[clamp(1.4rem,3.6vw,2.5rem)]' : 'text-[clamp(2.5rem,5vw,3.5rem)]'}`}>
      <span className="sr-only">{exact}</span>
      <span aria-hidden="true">{n === goal ? exact : `${before}${/\s/.test(digits) ? n.toLocaleString('fr-FR').replace(/\s/g, '\u00a0') : n}${after}`}</span>
    </span>
  )
}

export default function Numbers() {
  const { statsTitle, statsText, projectsLabel } = profile
  // Le premier chiffre se compte tout seul : les projets en ligne.
  const projects = useData('/api/projects', 'projects').data?.projects?.length
  const stats = [...(projectsLabel && projects ? [{ value: String(projects), label: projectsLabel }] : []), ...profile.stats]
  if (!stats.length) return null
  return (
    <section aria-label="Chiffres" className="pb-24 sm:pb-32">
      <Wrap>
        <Reveal className="grid gap-12 rounded-[32px] bg-night px-6 py-12 text-white sm:px-12 sm:py-16 lg:grid-cols-[5fr_6fr]">
          <div>
            <h2 className={h2}>{statsTitle}</h2>
            <p className="mt-5 max-w-[380px] text-pretty text-[17px] leading-relaxed text-white/65">{statsText}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-10">
            {stats.map((s, i) => (
              <div key={i} className="flex flex-col-reverse justify-end">
                <dt className="mt-3 max-w-[210px] text-pretty text-[15px] leading-snug text-white/65">{s.label}</dt>
                <dd><Count text={s.value} /></dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </Wrap>
    </section>
  )
}
