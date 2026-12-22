import { useState } from 'react'
import { content } from '../content'
import Section from '../components/Section'
import Reveal from '../components/Reveal'

const ACCENTS = {
  frontend: '#79c0ff',
  mobile: '#7ee787',
  backend: '#ffa657',
  tools: '#ff7b72',
}

/*
  Une pastille de la bande de logos, pensee pour le fond brun : contour clair et
  logo sable au repos ; au survol le contour s'eclaircit et le logo prend ses
  couleurs (les versions couleur sont dessinees pour un fond sombre).
*/
function Logo({ item }) {
  return (
    <span className="group inline-flex items-center gap-2.5 rounded-full px-4 py-2.5 ring-1 ring-sand/25 transition-colors duration-300 hover:bg-sand/[0.06] hover:ring-sand/60">
      <span className="relative h-5 w-5">
        {item.raster ? (
          // Logos raster (webp) : deja sur fond propre, on garde leurs couleurs.
          <img
            src={`/logos/${item.slug}.webp`}
            alt=""
            className="absolute inset-0 h-full w-full rounded-[4px] object-contain opacity-80 transition-opacity duration-300 group-hover:opacity-100"
            loading="lazy"
          />
        ) : (
          <>
            <img
              src={`/logos/${item.slug}.svg`}
              alt=""
              className="absolute inset-0 h-full w-full object-contain opacity-70 brightness-0 invert transition-opacity duration-300 group-hover:opacity-0"
              loading="lazy"
            />
            <img
              src={`/logos/${item.slug}-color.svg`}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              loading="lazy"
            />
          </>
        )}
      </span>
      <span className="font-mono text-xs text-sand/70 transition-colors duration-300 group-hover:text-sand">
        {item.name}
      </span>
    </span>
  )
}

/*
  Les competences, avec leurs preuves. Quatre grandes lignes editoriales :
  le domaine, les outils en grand titre, et a droite les projets ou ils ont
  vraiment servi. Les projets ne sont pas ecrits a la main : ils se deduisent
  des `tags` de chaque projet dans content.js, donc rien n'est affirme sans
  projet derriere. Un outil sans projet (Git, Figma…) reste liste, sans preuve.
  Survol (ou focus) d'un outil : seuls les projets qui l'utilisent restent
  allumes. Survol d'une ligne : les autres s'estompent.
*/
const norm = (t) => t.trim().toLowerCase()

function Row({ grp, i, projects }) {
  const [tool, setTool] = useState(null)
  const accent = ACCENTS[grp.key]
  const used = (name) =>
    projects.filter((p) => !grp.exclude?.includes(p.name) && p.tags?.some((t) => norm(t) === norm(name))).map((p) => p.name)
  const proofs = projects.filter((p) => !grp.exclude?.includes(p.name) && grp.items.some((it) => p.tags?.some((t) => norm(t) === norm(it))))
  const lit = tool ? used(tool) : null

  return (
    <li className="grid grid-cols-1 gap-x-10 gap-y-5 border-t border-sand/15 py-8 sm:py-10 lg:grid-cols-[13rem_minmax(0,1fr)_minmax(0,18rem)] lg:items-start">
      <div>
        <div className="flex items-center gap-4 lg:block">
          <span className="font-mono text-xs tabular text-clay">{String(i + 1).padStart(2, '0')}</span>
          <h3 className="font-display text-xl font-semibold text-sand lg:mt-3">{grp.label}</h3>
        </div>
        <span aria-hidden="true" className="mt-2 block h-[3px] w-10 rounded-full" style={{ background: accent }} />
      </div>

      <ul className="flex flex-wrap items-baseline gap-x-5 gap-y-1 font-display text-[clamp(1.9rem,3.6vw,3.1rem)] font-semibold leading-[1.15] tracking-[-0.03em]">
        {grp.items.map((it) => {
          const has = used(it).length > 0
          const on = tool === it
          return (
            <li
              key={it}
              tabIndex={has ? 0 : undefined}
              onMouseEnter={() => has && setTool(it)}
              onMouseLeave={() => setTool(null)}
              onFocus={() => has && setTool(it)}
              onBlur={() => setTool(null)}
              className={`rounded-md outline-offset-4 transition-colors duration-300 ${
                on ? 'text-clay' : 'text-sand'
              }`}
            >
              {it}
            </li>
          )
        })}
      </ul>

      <div>
        {proofs.length > 0 && (
          <>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-sand/60">Utilisé dans</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {proofs.map((p) => {
              const dim = lit && !lit.includes(p.name)
              return (
                <li
                  key={p.name}
                  className={`rounded-full px-3.5 py-1.5 font-mono text-xs ring-1 transition-all duration-300 ${
                    lit && !dim ? 'bg-clay text-cocoa ring-clay' : 'text-sand ring-sand/30'
                  } ${dim ? 'opacity-30' : ''}`}
                >
                  {p.name}
                </li>
              )
            })}
          </ul>
          </>
        )}
      </div>
    </li>
  )
}

export default function Expertise() {
  const { expertise, work } = content

  return (
    <Section id="expertise" kicker="Expertise" lead={expertise.lead} tone="cocoa" className="[--accent:#F08A4B]">
      <Reveal soft>
        <ul className="dimlist border-b border-sand/15">
          {expertise.groups.map((grp, i) => (
            <Row key={grp.key} grp={grp} i={i} projects={work.projects} />
          ))}
        </ul>
      </Reveal>

      {/* Deux bandes de logos qui defilent en sens inverse ; elles s'arretent
          au survol (pour lire) et restent immobiles sous « animations reduites ». */}
      <div className="marquee-mask mt-12 space-y-3">
        {[false, true].map((reverse) => (
          <div key={String(reverse)} className="marquee group/m overflow-hidden">
            <div className={`marquee-track flex w-max gap-2.5 ${reverse ? 'marquee-reverse' : ''}`}>
              {[...expertise.logos, ...expertise.logos].map((l, i) => (
                <span key={i} aria-hidden={i >= expertise.logos.length || undefined}>
                  <Logo item={l} />
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Section>
  )
}
