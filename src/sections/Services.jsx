import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { content } from '../content'
import Section from '../components/Section'
import { chooseProject } from '../motion/contactDraft'

const ease = [0.16, 1, 0.3, 1]

/*
  Les services, en deux onglets (Entreprises / Independants et commerces), chacun avec
  quatre cartes compactes (2 × 2) sur fond sable : une icone dessinee au trait,
  le titre, une courte description et une fleche, sur une seule ligne. Au
  survol, un aplat orange monte du bas, l'icone grossit legerement et la fleche
  tourne ; tout revient en place quand la souris s'en va. Chaque carte descend
  au formulaire du contact avec le service deja choisi. Sur telephone, elles
  s'empilent sur une colonne.

  Sous les onglets, le deroule d'un projet en quatre etapes et la mention
  « sur devis » : ce qu'un client se demande avant d'ecrire.
*/
const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

// Une icone par service ; `icon` dans le contenu en donne la cle.
const ICONS = {
  // Site vitrine : une fenetre de navigateur avec un titre et une image
  vitrine: (
    <svg viewBox="0 0 64 64" {...stroke}>
      <rect x="6" y="10" width="52" height="44" rx="5" />
      <path d="M6 20h52" />
      <circle cx="12" cy="15" r="1.2" />
      <circle cx="17" cy="15" r="1.2" />
      <circle cx="22" cy="15" r="1.2" />
      <path d="M14 30h16M14 36h11" />
      <rect x="36" y="27" width="15" height="13" rx="2" />
      <path d="M36 37l4-4 4 3 3-2 4 3" />
      <rect x="14" y="43" width="12" height="5" rx="2.5" />
    </svg>
  ),
  // SaaS : un tableau de bord, une courbe et des barres
  saas: (
    <svg viewBox="0 0 64 64" {...stroke}>
      <rect x="6" y="10" width="52" height="44" rx="5" />
      <path d="M18 10v44" />
      <path d="M10 18h4M10 24h4M10 30h4" />
      <path d="M24 34l7-7 6 5 9-11 6 4" />
      <path d="M26 48v-5M33 48v-9M40 48v-6M47 48v-11" />
    </svg>
  ),
  // Application e-commerce : un sac de courses et une etiquette de prix
  ecom: (
    <svg viewBox="0 0 64 64" {...stroke}>
      <path d="M14 22h32l-3 32H17z" />
      <path d="M23 22v-4a7 7 0 0 1 14 0v4" />
      <path d="M23 29a7 7 0 0 0 14 0" />
      <path d="M44 34l10-10h6v6L50 40z" />
      <circle cx="56" cy="28" r="1.2" />
    </svg>
  ),
  // Application mobile : un telephone, des cartes et une notification
  mobile: (
    <svg viewBox="0 0 64 64" {...stroke}>
      <rect x="18" y="6" width="28" height="52" rx="6" />
      <path d="M28 11h8" />
      <rect x="23" y="18" width="18" height="10" rx="2" />
      <path d="M23 34h18M23 40h12" />
      <circle cx="32" cy="51" r="2" />
      <circle cx="48" cy="12" r="5" />
      <path d="M48 10v2.5" />
    </svg>
  ),
  // API : deux accolades autour de trois points
  api: (
    <svg viewBox="0 0 64 64" {...stroke}>
      <path d="M26 10c-7 0-9 3-9 9v6c0 4-3 5-6 7 3 2 6 3 6 7v6c0 6 2 9 9 9" />
      <path d="M38 10c7 0 9 3 9 9v6c0 4 3 5 6 7-3 2-6 3-6 7v6c0 6-2 9-9 9" />
      <circle cx="26" cy="32" r="1.2" />
      <circle cx="32" cy="32" r="1.2" />
      <circle cx="38" cy="32" r="1.2" />
    </svg>
  ),
  // Reprise de projet : une branche qui revient se fondre dans le tronc
  reprise: (
    <svg viewBox="0 0 64 64" {...stroke}>
      <circle cx="20" cy="14" r="5" />
      <circle cx="20" cy="50" r="5" />
      <circle cx="46" cy="24" r="5" />
      <path d="M20 19v26M46 29c0 10-8 12-26 17" />
    </svg>
  ),
}

export default function Services() {
  const { services } = content
  const [tab, setTab] = useState(0)
  const tabRefs = useRef([])
  const active = services.audiences[tab]
  // Le nom du service tel qu'il apparait dans le menu du formulaire.
  const typeFor = (title) => (title === 'Application e-commerce' ? 'Boutique en ligne' : title)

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
    <Section id="services" kicker="Services" lead={services.lead} tone="dune">
      <div
        role="tablist"
        aria-label="Pour qui"
        onKeyDown={onKeyDown}
        className="relative mb-6 inline-flex rounded-full bg-paper p-1 ring-1 ring-ink/10 sm:mb-8"
      >
        {services.audiences.map((a, i) => {
          const on = i === tab
          return (
            <button
              key={a.id}
              ref={(el) => (tabRefs.current[i] = el)}
              type="button"
              role="tab"
              id={`services-tab-${a.id}`}
              aria-selected={on}
              aria-controls={`services-panel-${a.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setTab(i)}
              className={`relative min-h-[44px] rounded-full px-5 font-mono text-xs uppercase tracking-[0.12em] transition-colors duration-300 sm:px-7 ${
                on ? 'text-paper' : 'text-graphite hover:text-ink'
              }`}
            >
              {on && (
                <motion.span
                  layoutId="services-tab-pill"
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={{ duration: 0.5, ease }}
                />
              )}
              <span className="relative">
                {a.short ? (
                  <>
                    <span className="sm:hidden">{a.short}</span>
                    <span className="hidden sm:inline">{a.label}</span>
                  </>
                ) : (
                  a.label
                )}
              </span>
            </button>
          )
        })}
      </div>

      <div id={`services-panel-${active.id}`} role="tabpanel" aria-labelledby={`services-tab-${active.id}`}>
        <p className="mb-8 max-w-xl text-pretty font-light leading-relaxed text-graphite sm:mb-10">{active.intro}</p>
        <ul key={active.id} className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          {active.items.map((s, i) => (
            <motion.li
              key={s.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.8, delay: (i % 2) * 0.08 + Math.floor(i / 2) * 0.06, ease }}
            >
              {/* Carte compacte : l'icone, le texte, la fleche, sur une seule ligne. */}
              <a
                href="#contact"
                onClick={() => chooseProject(typeFor(s.title))}
                data-cursor="Choisir"
                className="group relative flex h-full items-center gap-4 overflow-hidden rounded-[1.6rem] bg-paper p-4 ring-1 ring-ink/10 transition-shadow duration-500 hover:shadow-[0_24px_50px_-28px_rgba(36,21,13,0.45)] sm:gap-5 sm:p-5"
              >
                {/* l'aplat orange qui monte au survol */}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-bottom scale-y-0 bg-ember transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100 group-focus-visible:scale-y-100"
                />

                <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-dune text-ember transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-rotate-3 group-hover:scale-105 group-hover:bg-paper sm:h-16 sm:w-16">
                  <span className="block h-8 w-8 sm:h-9 sm:w-9">{ICONS[s.icon]}</span>
                </span>

                <div className="relative min-w-0 flex-1">
                  <h3 className="font-display text-[clamp(1.2rem,1.9vw,1.5rem)] font-semibold leading-[1.1] tracking-[-0.02em] text-ink transition-colors duration-300 group-hover:text-paper">
                    {s.title}
                  </h3>
                  <p className="mt-1.5 text-pretty text-sm font-light leading-relaxed text-graphite transition-colors duration-300 group-hover:text-paper/90">
                    {s.desc}
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full ring-1 ring-ink/20 transition-all duration-500 group-hover:rotate-45 group-hover:bg-paper group-hover:text-ember group-hover:ring-paper"
                >
                  ↗
                </span>
              </a>
            </motion.li>
          ))}
        </ul>

        {/* L'offre d'integrer l'equipe, a distance : sous les cartes, pleine largeur. */}
        {active.join && (
          <motion.a
            key={`${active.id}-join`}
            href="#contact"
            onClick={() => chooseProject(active.join.type)}
            data-cursor="Choisir"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.9, ease }}
            className="group relative mt-4 flex flex-col gap-6 overflow-hidden rounded-[1.6rem] bg-cocoa p-7 text-sand sm:mt-4 sm:flex-row sm:items-center sm:justify-between sm:p-8"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 origin-left scale-x-0 bg-ember transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100"
            />
            <div className="relative max-w-2xl">
              <h3 className="font-display text-[clamp(1.6rem,3vw,2.4rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
                {active.join.title}
              </h3>
              <p className="mt-3 text-pretty font-light leading-relaxed text-sand/85">{active.join.desc}</p>
            </div>
            <span className="relative inline-flex min-h-[48px] shrink-0 items-center gap-3 self-start rounded-full bg-sand px-6 font-mono text-xs uppercase tracking-[0.1em] text-cocoa sm:self-auto">
              {active.join.cta}
              <span aria-hidden="true" className="transition-transform duration-300 group-hover:rotate-45">↗</span>
            </span>
          </motion.a>
        )}
      </div>

      {/* Le deroule d'un projet, commun aux deux onglets. */}
      <div className="mt-16 sm:mt-20">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <h3 className="font-display text-[clamp(1.5rem,2.6vw,2rem)] font-semibold tracking-[-0.02em] text-ink">
            {services.process.title}
          </h3>
          <p className="text-pretty font-light text-graphite">{services.process.note}</p>
        </div>
        <ol className="mt-8 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {services.process.steps.map((st, i) => (
            <motion.li
              key={st.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, delay: i * 0.07, ease }}
              className="border-t border-ink/15 pt-5"
            >
              <span className="tabular font-mono text-xs tracking-[0.16em] text-ember">{String(i + 1).padStart(2, '0')}</span>
              <h4 className="mt-3 font-display text-lg font-semibold tracking-[-0.01em] text-ink">{st.title}</h4>
              <p className="mt-2 text-pretty text-sm font-light leading-relaxed text-graphite">{st.text}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </Section>
  )
}
