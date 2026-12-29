import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import { content } from '../content'
import Cover from '../components/Cover'
import Button from '../ui/Button'
import Field from '../ui/Field'
import Icon from '../ui/icons'
import { openProject } from '../motion/projectSheet'

const EVERY = 5000 // ms par projet, tant que personne ne touche a la fenetre

const Initial = ({ p, on }) => (
  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-[11px] font-semibold ${on ? 'bg-accentsoft text-accentink' : 'bg-ink/[0.06] text-soft'}`}>{p.name[0]}</span>
)

/*
  La fenetre : mes projets comme dans une application. A gauche la liste, au
  milieu l'apercu, a droite le role et les outils. Elle passe seule d'un projet a
  l'autre ; des qu'on choisit, elle s'arrete et obeit.
*/
function Window() {
  const { projects } = content.work
  const [i, setI] = useState(0)
  const [auto, setAuto] = useState(true)
  const ref = useRef(null)
  const chipsRef = useRef(null)
  const seen = useInView(ref, { amount: 0.3 })
  const reduce = useReducedMotion()
  const p = projects[i]

  useEffect(() => {
    if (!auto || !seen || reduce) return
    const t = setTimeout(() => setI((v) => (v + 1) % projects.length), EVERY)
    return () => clearTimeout(t)
  }, [auto, seen, reduce, i, projects.length])

  // Sur telephone, la pastille du projet montre reste visible dans sa rangee.
  useEffect(() => {
    const row = chipsRef.current
    const chip = row?.children[i]
    if (chip) row.scrollTo({ left: chip.offsetLeft - 12, behavior: reduce ? 'auto' : 'smooth' })
  }, [i, reduce])

  const pick = (k) => {
    setAuto(false)
    setI(k)
  }

  return (
    <div ref={ref} onPointerEnter={(e) => e.pointerType === 'mouse' && setAuto(false)} className="rounded-[26px] border border-white/60 bg-white/35 dark:border-white/10 dark:bg-white/[0.06] p-2 shadow-window backdrop-blur-md sm:rounded-[30px] sm:p-3">
      <div className="overflow-hidden rounded-[18px] border border-ink/[0.06] bg-muted text-left text-[13px] leading-5">
        <div className="grid grid-cols-[minmax(0,1fr)] md:h-[560px] md:grid-cols-[208px_minmax(0,1fr)] xl:grid-cols-[208px_minmax(0,1fr)_264px]">
          <div className="hidden flex-col px-2.5 pt-3 md:flex">
            <div className="flex items-center gap-2 px-1.5 text-sm font-medium">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-ink text-[11px] font-semibold text-onink">HK</span>
              Hermès Kongo
            </div>
            <p className="mt-5 px-1.5 text-xs text-soft">Projets</p>
            <ul className="mt-1.5">
              {projects.map((x, k) => (
                <li key={x.name}>
                  <button
                    type="button"
                    onClick={() => pick(k)}
                    aria-pressed={k === i}
                    className={`relative flex h-9 w-full items-center gap-2 rounded-lg px-1.5 text-left transition-colors duration-200 ${k === i ? 'font-medium text-ink' : 'text-soft hover:text-ink'}`}
                  >
                    {k === i && <motion.span layoutId="win-mark" aria-hidden="true" className="absolute inset-0 rounded-lg bg-card shadow-tile" transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} />}
                    <span className="relative"><Initial p={x} on={k === i} /></span>
                    <span className="relative truncate">{x.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="m-2 flex min-w-0 flex-col rounded-[14px] border border-ink/[0.06] bg-card md:ml-0 xl:mr-0">
            <div ref={chipsRef} className="no-scrollbar relative flex gap-1.5 overflow-x-auto p-2 md:hidden">
              {projects.map((x, k) => (
                <button
                  key={x.name}
                  type="button"
                  onClick={() => pick(k)}
                  aria-pressed={k === i}
                  className={`h-10 shrink-0 rounded-full px-3.5 transition-colors duration-300 ${k === i ? 'bg-ink font-medium text-onink' : 'bg-muted text-soft'}`}
                >
                  {x.name}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 px-3 pb-3 md:p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{p.name}</p>
                <p className="truncate text-xs text-soft">{p.category}</p>
              </div>
              {p.badge && <span className="shrink-0 rounded-full bg-accentsoft px-2.5 py-1 text-xs leading-4 text-accentink">{p.badge}</span>}
            </div>
            <button type="button" onClick={() => openProject(p)} aria-label={`Ouvrir la fiche de ${p.name}`} className="relative mx-2 block aspect-[3/2] overflow-hidden rounded-[10px] md:mx-3">
              <AnimatePresence initial={false}>
                <motion.span key={p.name} className="absolute inset-0 block" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
                  <Cover p={p} eager />
                </motion.span>
              </AnimatePresence>
            </button>
            <p className="line-clamp-3 px-3 py-3 text-soft xl:hidden">{p.pitch}</p>
          </div>

          <div className="m-2 hidden flex-col rounded-[14px] border border-ink/[0.06] bg-card p-4 xl:flex">
            <p className="text-sm font-medium">Détails</p>
            <p className="mt-4 text-xs text-soft">En bref</p>
            <p className="mt-1 line-clamp-6 min-h-[120px]">{p.pitch}</p>
            <p className="mt-4 text-xs text-soft">Mon rôle</p>
            <p className="mt-1 truncate">{p.participation.role}</p>
            <p className="mt-4 text-xs text-soft">Outils</p>
            <p className="mt-1 truncate">{p.tags.slice(0, 3).join(', ')}</p>
            <button type="button" onClick={() => openProject(p)} className="mt-5 flex h-10 items-center justify-center gap-2 rounded-full bg-ink font-medium text-onink transition-colors hover:bg-ink/85">
              Ouvrir la fiche <Icon name="arrow" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Hero() {
  const { identity } = content
  const at = (ms) => ({ style: { animationDelay: `${ms}ms` } })
  return (
    <section id="top" className="px-2 pt-2 sm:px-3 sm:pt-3">
      <div className="relative isolate mx-auto max-w-[1800px] overflow-hidden rounded-[28px] sm:rounded-[36px] lg:rounded-[40px]">
        <Field className="-z-10" ceiling={700} />
        <div className="relative mx-auto flex max-w-[960px] flex-col items-center px-5 pt-[7.5rem] text-center sm:pt-36 lg:pt-[9.5rem]">
          <a
            href={identity.announce.href}
            className="appear group inline-flex h-[34px] whitespace-nowrap items-center gap-2 rounded-full border border-ink/[0.06] bg-card pl-1.5 pr-3 text-[13px] font-medium leading-none shadow-tile"
            {...at(80)}
          >
            <span className="flex h-[22px] items-center rounded-full bg-accentsoft px-2 text-xs text-accentink">{identity.announce.tag}</span>
            {identity.announce.text}
            <Icon name="chevron" className="-ml-1 h-3.5 w-3.5 opacity-50 transition-transform duration-300 group-hover:translate-x-0.5" />
          </a>
          <h1 className="appear mt-7 text-balance text-[clamp(2.45rem,5.6vw,4.5rem)] font-medium leading-[1.02] tracking-[-0.04em]" {...at(160)}>
            {identity.tagline.map((l, i) => (
              <span key={l} className="sm:block">{l}{i < identity.tagline.length - 1 ? ' ' : ''}</span>
            ))}
          </h1>
          <p className="appear mt-6 max-w-[620px] text-pretty text-[17px] leading-[1.55] text-ink/70 sm:text-xl sm:leading-[1.5]" {...at(240)}>
            {identity.audience}
          </p>
          <div className="appear mt-8 flex flex-wrap justify-center gap-2" {...at(320)}>
            <Button tone="hero" size="lg" href="#contact">Démarrer un projet</Button>
            <Button tone="soft" size="lg" icon="down" href={identity.cv.url} download={identity.cv.filename}>Mon CV</Button>
          </div>
        </div>
        <div className="appear relative mx-auto mt-12 max-w-[1136px] px-3 sm:mt-14 sm:px-6 md:h-[470px]" style={{ '--appear-y': '48px', animationDelay: '420ms' }}>
          <div className="-mb-6 md:mb-0"><Window /></div>
        </div>
      </div>
    </section>
  )
}
