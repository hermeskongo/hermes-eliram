import { useState } from 'react'
import { content } from '../content'
import Section from '../components/Section'
import Reveal from '../components/Reveal'

const ACCENTS = {
  frontend: '#54A4DD',
  mobile: '#8EC5EC',
  backend: '#BBDCF3',
  tools: '#E6EEF5',
}

/*
  Le logo d'un outil, devant son nom. Au repos il prend la couleur du texte
  (version encre retournee en sable) ; quand l'outil est survole ou selectionne
  il prend ses couleurs (les versions couleur sont dessinees pour un fond sombre).
*/
function Icon({ slug, on }) {
  if (!slug) return null
  return (
    <span aria-hidden="true" className="relative inline-block h-[0.78em] w-[0.78em] shrink-0 self-center">
      <img
        src={`/logos/${slug}.svg`}
        alt=""
        loading="lazy"
        className={`absolute inset-0 h-full w-full object-contain brightness-0 invert transition-opacity duration-300 group-hover:opacity-0 ${
          on ? 'opacity-0' : 'opacity-90'
        }`}
      />
      <img
        src={`/logos/${slug}-color.svg`}
        alt=""
        loading="lazy"
        className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 group-hover:opacity-100 ${
          on ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </span>
  )
}

/*
  Les competences, avec leurs preuves. Quatre grandes lignes editoriales :
  le domaine, les outils en grand titre, et a droite les projets ou ils ont
  vraiment servi. Les projets ne sont pas ecrits a la main : ils se deduisent
  des `tags` de chaque projet dans content.js, donc rien n'est affirme sans
  projet derriere. Un outil sans projet (Figma, Vite…) reste liste, sans preuve.
  Survol (ou focus) d'un outil : seuls les projets qui l'utilisent restent
  allumes. Survol d'une ligne : les autres s'estompent.
*/
const norm = (t) => t.trim().toLowerCase()

function Row({ grp, i, projects, icons }) {
  const [tool, setTool] = useState(null)
  const accent = ACCENTS[grp.key]
  const used = (name) =>
    projects.filter((p) => !grp.exclude?.includes(p.name) && p.tags?.some((t) => norm(t) === norm(name))).map((p) => p.name)
  const proofs = projects.filter((p) => !grp.exclude?.includes(p.name) && grp.items.some((it) => p.tags?.some((t) => norm(t) === norm(it))))
  const lit = tool ? used(tool) : null

  return (
    <li className="grid grid-cols-1 gap-x-10 gap-y-5 border-t border-sand/15 py-8 sm:py-10 lg:grid-cols-[10rem_minmax(0,1fr)_minmax(0,16rem)] lg:items-start">
      <div>
        <div className="flex items-center gap-4 lg:block">
          <span className="font-mono text-xs tabular text-clay">{String(i + 1).padStart(2, '0')}</span>
          <h3 className="font-display text-xl font-semibold text-sand lg:mt-3">{grp.label}</h3>
        </div>
        <span aria-hidden="true" className="mt-2 block h-[3px] w-10 rounded-full" style={{ background: accent }} />
      </div>

      <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 font-display text-[clamp(1.7rem,3vw,2.6rem)] font-semibold leading-[1.15] tracking-[-0.03em]">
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
              className={`group inline-flex items-center gap-3 rounded-md outline-offset-4 transition-colors duration-300 ${
                on ? 'text-clay' : 'text-sand'
              }`}
            >
              <Icon slug={icons?.[it]} on={on} />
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
    <Section id="expertise" kicker="Expertise" lead={expertise.lead} tone="cocoa" className="[--accent:#54A4DD]">
      <Reveal soft>
        <ul className="dimlist border-b border-sand/15">
          {expertise.groups.map((grp, i) => (
            <Row key={grp.key} grp={grp} i={i} projects={work.projects} icons={expertise.icons} />
          ))}
        </ul>
      </Reveal>
    </Section>
  )
}
