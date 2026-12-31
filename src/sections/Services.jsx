import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { sections } from '../data'
import Section from '../components/Section'
import Reveal, { ease } from '../components/Reveal'
import Field from '../ui/Field'
import Icon from '../ui/icons'
import { chooseProject } from '../motion/contactDraft'
import ServiceVisual from './ServiceVisuals'

/*
  Les services, en deux onglets. Chaque carte montre une petite interface animee
  et descend au formulaire avec le service deja choisi. La carte sombre propose
  d'integrer l'equipe. Dessous, le deroule d'un projet. Les textes, l'ordre et le
  nombre de services changent dans /admin.
*/

/* La largeur de chaque carte, sur six colonnes : des rangees pleines quel que soit leur
   nombre. Sur ordinateur trois par rangee, sauf une ou deux rangees de deux au debut. */
const HALF = 'md:col-span-3'
const THIRD = 'md:col-span-3 lg:col-span-2'
function widths(n) {
  if (n === 1) return ['md:col-span-6 lg:col-span-4 lg:col-start-2']
  const halves = n % 3 === 0 ? 0 : n % 3 === 2 ? 2 : 4
  const all = Array.from({ length: n }, (_, i) => (i < halves ? HALF : THIRD))
  if (n % 2) all[n - 1] = all[n - 1].replace('md:col-span-3', 'md:col-span-6') // sur tablette, la derniere finit la rangee
  return all
}

export default function Services() {
  const { services } = sections
  const [tab, setTab] = useState(0)
  const tabRefs = useRef([])
  const active = services.tabs[tab]
  if (!active) return null
  const width = widths(active.items.length + (active.join ? 1 : 0))

  // Fleches gauche/droite, Debut, Fin : le focus suit l'onglet choisi.
  const onKeyDown = (e) => {
    const n = services.tabs.length
    const next = { ArrowRight: (tab + 1) % n, ArrowLeft: (tab - 1 + n) % n, Home: 0, End: n - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    setTab(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <Section id="services" title={services.title} text={active.intro}>
      {services.tabs.length > 1 && (
        <div className="mt-8 flex justify-center">
          <div role="tablist" aria-label="Pour qui" onKeyDown={onKeyDown} className="inline-flex rounded-full bg-muted p-1">
            {services.tabs.map((a, i) => (
              <button
                key={a.id}
                ref={(el) => (tabRefs.current[i] = el)}
                type="button"
                role="tab"
                id={`tab-${a.id}`}
                aria-selected={i === tab}
                aria-controls="services-panel"
                tabIndex={i === tab ? 0 : -1}
                onClick={() => setTab(i)}
                className={`relative h-11 rounded-full px-5 text-sm transition-colors duration-300 ${i === tab ? 'font-medium' : 'text-soft hover:text-ink'}`}
              >
                {i === tab && <motion.span layoutId="tab-mark" aria-hidden="true" className="absolute inset-0 rounded-full bg-card shadow-tile" transition={{ duration: 0.4, ease }} />}
                <span className="relative">
                  <span className="sm:hidden">{a.short || a.label}</span>
                  <span className="hidden sm:inline">{a.label}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div id="services-panel" {...(services.tabs.length > 1 && { role: 'tabpanel', 'aria-labelledby': `tab-${active.id}` })} key={active.id} className="mt-10 grid gap-4 md:grid-cols-6 lg:gap-5">
        {active.items.map((s, i) => (
          <Reveal key={s.title} delay={(i % 2) * 0.08} className={width[i]}>
            <a href="#contact" onClick={() => chooseProject(s.title)} className="group flex h-full flex-col overflow-hidden rounded-[28px] bg-muted">
              <ServiceVisual name={s.visual} />
              <div className="px-6 pb-7 pt-4 sm:px-8 sm:pb-8">
                <h3 className="flex items-center justify-between gap-3 text-xl font-medium leading-snug tracking-[-0.02em]">
                  {s.title}
                  <Icon name="arrow" className="h-4 w-4 text-soft transition-transform duration-300 group-hover:translate-x-1" />
                </h3>
                <p className="mt-2 text-pretty text-[15px] leading-relaxed text-soft">{s.desc}</p>
              </div>
            </a>
          </Reveal>
        ))}
        {active.join && (
          <Reveal delay={0.16} className={width.at(-1)}>
            <a href="#contact" onClick={() => chooseProject('Collaboration à distance')} className="group relative isolate flex h-full min-h-[400px] flex-col overflow-hidden rounded-[28px] bg-night p-7 text-white sm:p-8">
              <Field variant="glow" ceiling={230} className="-z-10" />
              <h3 className="text-balance text-[1.7rem] font-medium leading-[1.12] tracking-[-0.03em]">{active.join.title}</h3>
              <p className="mt-3 text-pretty text-[15px] leading-relaxed text-white/75">{active.join.desc}</p>
              <span className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-coal">
                {active.join.cta}
                <Icon name="arrow" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </span>
            </a>
          </Reveal>
        )}
      </div>

      {(services.processTitle || services.processText) && (
        <div className="mt-20 text-center">
          {services.processTitle && <h3 className="text-2xl font-medium tracking-[-0.03em] sm:text-[1.75rem]">{services.processTitle}</h3>}
          {services.processText && <p className="mx-auto mt-3 max-w-[460px] text-pretty text-soft">{services.processText}</p>}
        </div>
      )}
      {services.steps.length > 0 && (
        <ol className={`mt-8 grid gap-4 sm:grid-cols-2 lg:gap-5 ${services.steps.length % 3 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          {services.steps.map((st, i) => (
            <Reveal as="li" key={i} delay={i * 0.07} className="rounded-[24px] bg-muted p-6">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-card font-mono text-xs text-ink/70">{String(i + 1).padStart(2, '0')}</span>
              <h4 className="mt-5 text-lg font-medium tracking-[-0.02em]">{st.title}</h4>
              {st.text && <p className="mt-1.5 text-pretty text-[15px] leading-relaxed text-soft">{st.text}</p>}
            </Reveal>
          ))}
        </ol>
      )}
    </Section>
  )
}
