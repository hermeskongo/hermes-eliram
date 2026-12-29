import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { content } from '../content'
import Section from '../components/Section'
import Reveal from '../components/Reveal'
import Cover from '../components/Cover'
import { linksOf } from '../components/ProjectSheet'
import { openProject } from '../motion/projectSheet'
import Button from '../ui/Button'
import Icon from '../ui/icons'

const TOP = 96 // sous la barre de navigation
const STEP = 14 // chaque carte laisse depasser la precedente

/*
  Les grandes cartes s'empilent : chacune se colle en haut, la suivante vient la
  recouvrir et elle recule un peu. Si une carte est plus haute que l'ecran
  (petit telephone, texte agrandi), rien ne se colle : la page defile normalement
  et tout reste lisible.
*/
function useStack(count) {
  const listRef = useRef(null)
  const [stack, setStack] = useState(false)
  const reduce = useReducedMotion()

  useEffect(() => {
    const measure = () => {
      const tallest = Math.max(...[...listRef.current.children].map((li) => li.offsetHeight))
      setStack(!reduce && tallest + TOP + STEP * (count - 1) + 12 <= window.innerHeight)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ;[...listRef.current.children].forEach((li) => ro.observe(li))
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [count, reduce])

  useEffect(() => {
    const items = [...listRef.current.children]
    const cards = items.map((li) => li.querySelector('article'))
    if (!stack) return cards.forEach((c) => (c.style.transform = ''))
    let raf = 0
    const update = () => {
      raf = 0
      const vh = window.innerHeight
      const covered = items.map((li, i) => {
        if (!i) return 0
        const stop = TOP + STEP * i
        return Math.min(1, Math.max(0, (vh - li.getBoundingClientRect().top) / (vh - stop)))
      })
      cards.forEach((c, i) => {
        const over = covered.slice(i + 1).reduce((a, b) => a + b, 0)
        c.style.transform = over ? `scale(${1 - over * 0.03})` : ''
      })
    }
    const onScroll = () => (raf ||= requestAnimationFrame(update))
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [stack])

  return [listRef, stack]
}

function BigCard({ p, n }) {
  const link = linksOf(p).find((l) => !l.internal)
  return (
    <article className="grid origin-top gap-2 rounded-[28px] bg-muted p-2.5 ring-1 ring-white lg:h-[500px] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:rounded-[32px] lg:p-3">
      <div className="order-last flex flex-col px-3 pb-4 pt-4 sm:px-6 lg:order-first lg:px-8 lg:py-8">
        <div className="flex items-center gap-3 text-sm text-soft">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-white font-mono text-xs text-ink/70">{String(n).padStart(2, '0')}</span>
          {p.category}
        </div>
        <h3 className="mt-4 text-[clamp(1.625rem,2.6vw,2.125rem)] font-medium leading-[1.12] tracking-[-0.03em] lg:mt-5">{p.name}</h3>
        <p className="mt-2 max-w-[420px] text-pretty text-[15px] leading-relaxed text-soft lg:mt-3 lg:text-base">{p.pitch}</p>
        <ul className="mt-5 hidden flex-col gap-2.5 text-[15px] leading-snug sm:flex lg:mt-auto">
          {p.points.map((t) => (
            <li key={t} className="flex items-center gap-3">
              <Icon name="check" className="h-4 w-4 text-accent" width={2} />
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-2 lg:mt-6">
          <Button as="button" type="button" onClick={() => openProject(p)} aria-label={`Voir la fiche de ${p.name}`}>Voir la fiche</Button>
          {link && <Button tone="white" icon="out" href={link.url} target="_blank" rel="noreferrer">{link.label}</Button>}
        </div>
      </div>
      <div className="relative flex items-center justify-center overflow-hidden rounded-[20px] bg-white p-4 sm:p-8 lg:rounded-[22px]">
        <div aria-hidden="true" className="paper-grid absolute inset-0" />
        <div className="relative w-full max-w-[560px]">
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => openProject(p)} className="block w-full overflow-hidden rounded-[14px] shadow-window ring-1 ring-ink/[0.06]">
            <Cover p={p} />
          </button>
          <span className="absolute -bottom-3 right-3 flex h-9 items-center gap-2 rounded-full bg-white px-3.5 text-[13px] font-medium shadow-tile ring-1 ring-ink/[0.06] sm:-right-3">
            <span className="h-2 w-2 rounded-full bg-[#2FB573]" />
            {p.badge}
          </span>
        </div>
      </div>
    </article>
  )
}

export default function Projects() {
  const { work } = content
  const big = work.projects.filter((p) => p.points)
  const small = work.projects.filter((p) => !p.points)
  const [listRef, stack] = useStack(big.length)

  return (
    <Section id="work" title={work.lead} text={work.text} className="pt-24 sm:pt-32">
      <ol ref={listRef} className="mt-14 flex flex-col gap-4 sm:mt-16 lg:gap-6">
        {big.map((p, i) => (
          <li key={p.name} className={stack ? 'sticky' : ''} style={stack ? { top: TOP + STEP * i } : undefined}>
            <BigCard p={p} n={i + 1} />
          </li>
        ))}
      </ol>

      <h3 className="mt-20 text-center text-2xl font-medium tracking-[-0.03em]">{work.more}</h3>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:gap-5">
        {small.map((p, i) => (
          <Reveal as="li" key={p.name} delay={(i % 2) * 0.08}>
            <button type="button" onClick={() => openProject(p)} className="group flex h-full w-full flex-col rounded-[28px] bg-muted p-2.5 text-left">
              <span className="block w-full overflow-hidden rounded-[20px]">
                <Cover p={p} className="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]" />
              </span>
              <span className="block px-4 pb-5 pt-5 sm:px-5">
                <span className="flex items-center justify-between gap-3">
                  <span className="text-xl font-medium tracking-[-0.02em]">{p.name}</span>
                  <Icon name="arrow" className="h-4 w-4 text-soft transition-transform duration-300 group-hover:translate-x-1" />
                </span>
                {p.badge && <span className="mt-1 block text-sm text-accentink">{p.badge}</span>}
                <span className="mt-2 block text-pretty text-[15px] leading-relaxed text-soft">{p.pitch}</span>
              </span>
            </button>
          </Reveal>
        ))}
      </ul>
    </Section>
  )
}
