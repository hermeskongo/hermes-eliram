import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { content } from '../content'
import Section from '../components/Section'
import Reveal, { ease } from '../components/Reveal'
import Field from '../ui/Field'
import Icon from '../ui/icons'
import { chooseProject } from '../motion/contactDraft'
import ServiceVisual from './ServiceVisuals'

/*
  Les services, en deux onglets. Chaque carte montre une petite interface animee
  et descend au formulaire avec le service deja choisi. La carte sombre propose
  d'integrer l'equipe. Dessous, le deroule d'un projet.
*/
const typeFor = (title) => (title === 'Application e-commerce' ? 'Boutique en ligne' : title)

export default function Services() {
  const { services } = content
  const [tab, setTab] = useState(0)
  const tabRefs = useRef([])
  const active = services.audiences[tab]
  const five = !!active.join

  // Fleches gauche/droite, Debut, Fin : le focus suit l'onglet choisi.
  const onKeyDown = (e) => {
    const n = services.audiences.length
    const next = { ArrowRight: (tab + 1) % n, ArrowLeft: (tab - 1 + n) % n, Home: 0, End: n - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    setTab(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <Section id="services" title={services.lead} text={active.intro}>
      <div className="mt-8 flex justify-center">
        <div role="tablist" aria-label="Pour qui" onKeyDown={onKeyDown} className="inline-flex rounded-full bg-muted p-1">
          {services.audiences.map((a, i) => (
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
              {i === tab && <motion.span layoutId="tab-mark" aria-hidden="true" className="absolute inset-0 rounded-full bg-white shadow-tile" transition={{ duration: 0.4, ease }} />}
              <span className="relative">
                <span className="sm:hidden">{a.short || a.label}</span>
                <span className="hidden sm:inline">{a.label}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div id="services-panel" role="tabpanel" aria-labelledby={`tab-${active.id}`} key={active.id} className="mt-10 grid gap-4 md:grid-cols-6 lg:gap-5">
        {active.items.map((s, i) => (
          <Reveal key={s.title} delay={(i % 2) * 0.08} className={`md:col-span-3 ${five && i > 1 ? 'lg:col-span-2' : ''}`}>
            <a href="#contact" onClick={() => chooseProject(typeFor(s.title))} className="group flex h-full flex-col overflow-hidden rounded-[28px] bg-muted">
              <ServiceVisual name={s.icon} />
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
          <Reveal delay={0.16} className="md:col-span-6 lg:col-span-2">
            <a href="#contact" onClick={() => chooseProject(active.join.type)} className="group relative isolate flex h-full min-h-[400px] flex-col overflow-hidden rounded-[28px] bg-night p-7 text-white sm:p-8">
              <Field variant="glow" ceiling={230} className="-z-10" />
              <h3 className="text-balance text-[1.7rem] font-medium leading-[1.12] tracking-[-0.03em]">{active.join.title}</h3>
              <p className="mt-3 text-pretty text-[15px] leading-relaxed text-white/75">{active.join.desc}</p>
              <span className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-ink">
                {active.join.cta}
                <Icon name="arrow" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </span>
            </a>
          </Reveal>
        )}
      </div>

      <div className="mt-20 text-center">
        <h3 className="text-2xl font-medium tracking-[-0.03em] sm:text-[1.75rem]">{services.process.title}</h3>
        <p className="mx-auto mt-3 max-w-[460px] text-pretty text-soft">{services.process.note}</p>
      </div>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {services.process.steps.map((st, i) => (
          <Reveal as="li" key={st.title} delay={i * 0.07} className="rounded-[24px] bg-muted p-6">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white font-mono text-xs text-ink/70">{String(i + 1).padStart(2, '0')}</span>
            <h4 className="mt-5 text-lg font-medium tracking-[-0.02em]">{st.title}</h4>
            <p className="mt-1.5 text-pretty text-[15px] leading-relaxed text-soft">{st.text}</p>
          </Reveal>
        ))}
      </ol>
    </Section>
  )
}
