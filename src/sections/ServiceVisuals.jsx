import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import Icon from '../ui/icons'
import { ease } from '../components/Reveal'

/*
  Une petite interface par service, qui joue sa scene en boucle lente tant
  qu'elle est a l'ecran. Purement illustratif : cache aux lecteurs d'ecran.
*/

// Avance d'une etape toutes les `ms`, puis recommence. Fige a la derniere etape
// en « animations reduites ».
function useSteps(count, ms = 1300, hold = 3) {
  const ref = useRef(null)
  const seen = useInView(ref, { amount: 0.4 })
  const reduce = useReducedMotion()
  const [n, setN] = useState(1)
  useEffect(() => {
    if (!seen || reduce) return
    const t = setInterval(() => setN((v) => (v + 1) % (count + hold)), ms)
    return () => clearInterval(t)
  }, [seen, reduce, count, hold, ms])
  return [ref, reduce ? count : Math.min(n, count)]
}

const Tile = ({ className = '', children }) => (
  <div className={`rounded-2xl border border-ink/[0.06] bg-card shadow-tile ${className}`}>{children}</div>
)
const Chip = ({ icon }) => (
  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-muted text-ink/70"><Icon name={icon} /></span>
)
const pop = (on) => ({ initial: false, animate: { opacity: on ? 1 : 0, y: on ? 0 : 10 }, transition: { duration: 0.5, ease } })

function Saas() {
  const [ref, n] = useSteps(3)
  const bars = [[34, 48, 40, 62, 55, 70, 64], [42, 40, 58, 66, 60, 82, 74], [50, 56, 52, 78, 70, 88, 96]][Math.min(2, n)]
  const rows = [['Administrateur', 'Accès complet', true], ['Équipe', 'Commandes et clients', n >= 1], ['Invité', 'Lecture seule', n >= 2]]
  return (
    <div ref={ref} className="grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <Tile className="hidden flex-col p-4 lg:flex">
        <p className="font-medium">Activité</p>
        <p className="text-soft">Cette semaine</p>
        <div className="mt-4 flex h-[136px] items-end gap-2">
          {bars.map((h, i) => (
            <motion.span key={i} initial={false} animate={{ height: `${h}%` }} transition={{ duration: 0.9, delay: i * 0.04, ease }} className={`flex-1 rounded-md ${i === 6 ? 'bg-accent' : 'bg-accentsoft'}`} />
          ))}
        </div>
      </Tile>
      <Tile className="p-2">
        {rows.map(([t, s, on]) => (
          <div key={t} className="flex items-center gap-3 p-2">
            <Chip icon="user" />
            <span className="min-w-0 flex-1"><span className="block truncate font-medium">{t}</span><span className="block truncate text-soft">{s}</span></span>
            <span className={`flex h-5 w-9 rounded-full p-0.5 transition-colors duration-500 ${on ? 'bg-accent' : 'bg-line'}`}>
              <span className={`h-4 w-4 rounded-full bg-white shadow transition-transform duration-500 ${on ? 'translate-x-4' : ''}`} />
            </span>
          </div>
        ))}
      </Tile>
    </div>
  )
}

function Api() {
  const [ref, n] = useSteps(4, 1100)
  const rows = [['POST', '/commandes', '201', 'cart'], ['POST', '/paiements', '200', 'card'], ['GET', '/commandes/suivi', '200', 'code'], ['EVENT', 'commande.livrée', 'envoyé', 'bell']]
  return (
    <div ref={ref} className="flex flex-col gap-2">
      {rows.map(([m, path, s, icon], i) => (
        <motion.div key={path} {...pop(n > i)}>
          <Tile className="flex items-center gap-3 p-2">
            <Chip icon={icon} />
            <span className="min-w-0 flex-1 truncate font-mono text-xs"><span className="text-accentink">{m}</span> {path}</span>
            <span className="mr-1 rounded-full bg-[#E4F6EC] dark:bg-[#143526] px-2 py-0.5 font-mono text-[11px] text-[#17683F] dark:text-[#7FDCAB]">{s}</span>
          </Tile>
        </motion.div>
      ))}
    </div>
  )
}

function Ecom() {
  const [ref, n] = useSteps(3)
  const states = ['Reçue', 'Payée', 'Préparée', 'Livrée']
  return (
    <div ref={ref}>
      <Tile className="p-4">
        <div className="flex items-center gap-3">
          <Chip icon="cart" />
          <span className="flex-1"><span className="block font-medium">Nouvelle commande</span><span className="block text-soft">3 articles</span></span>
          <span className="rounded-full bg-accentsoft px-2.5 py-1 text-xs text-accentink">{states[n]}</span>
        </div>
        <div className="mt-5 flex gap-1.5">
          {states.map((s, i) => (
            <span key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <motion.span className="block h-full origin-left bg-accent" initial={false} animate={{ scaleX: n >= i ? 1 : 0 }} transition={{ duration: 0.6, ease }} />
            </span>
          ))}
        </div>
        <ul className="mt-4 space-y-2">
          {['Paiement confirmé', 'Client prévenu'].map((t, i) => (
            <li key={t} className={`flex items-center gap-2.5 transition-colors duration-500 ${n > i ? 'text-ink' : 'text-ink/35'}`}>
              <span className={`grid h-[18px] w-[18px] place-items-center rounded-full transition-colors duration-500 ${n > i ? 'bg-accent text-white' : 'bg-line text-transparent'}`}><Icon name="check" className="h-3 w-3" width={3} /></span>
              {t}
            </li>
          ))}
        </ul>
      </Tile>
    </div>
  )
}

function Mobile() {
  const [ref, n] = useSteps(2, 1500)
  return (
    <div ref={ref} className="relative mx-auto h-[290px] w-[196px] rounded-[34px] border border-ink/[0.08] bg-card p-3 shadow-tile">
      <span className="mx-auto block h-[18px] w-16 rounded-full bg-coal dark:bg-black" />
      <div className="mt-4 space-y-2.5">
        <span className="block h-20 rounded-xl bg-gradient-to-br from-[#CFE6F7] to-[#7DBDEB]" />
        <span className="block h-2.5 w-3/4 rounded-full bg-line" />
        <span className="block h-2.5 w-1/2 rounded-full bg-line" />
      </div>
      {[['bell', 'Votre livreur arrive', 'Dans 4 minutes', '-left-10 top-[74px]'], ['check', 'Commande livrée', 'Merci et à bientôt', '-right-8 top-[142px]']].map(([icon, t, s, pos], i) => (
        <motion.div key={t} {...pop(n > i)} className={`absolute w-[206px] ${pos}`}>
          <Tile className="flex items-center gap-2.5 p-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-accentsoft text-accentink"><Icon name={icon} /></span>
            <span><span className="block font-medium leading-4">{t}</span><span className="block text-xs text-soft">{s}</span></span>
          </Tile>
        </motion.div>
      ))}
    </div>
  )
}

function Vitrine() {
  const [ref, n] = useSteps(2, 1500)
  return (
    <div ref={ref} className="relative">
      <Tile className="overflow-hidden">
        <div className="flex items-center gap-1.5 border-b border-ink/[0.06] px-3 py-2.5">
          {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-line" />)}
          <span className="ml-2 h-5 flex-1 rounded-full bg-muted px-3 text-[11px] leading-5 text-soft">votre-activite.com</span>
        </div>
        <div className="grid grid-cols-2 gap-4 p-4">
          <div className="space-y-2.5 pt-3">
            <span className="block h-3.5 w-full rounded-full bg-ink/80" />
            <span className="block h-3.5 w-2/3 rounded-full bg-ink/80" />
            <span className="block h-2 w-full rounded-full bg-line" />
            <span className="block h-2 w-4/5 rounded-full bg-line" />
            <span className={`mt-1 inline-block rounded-full px-3 py-1.5 text-xs font-medium text-onink transition-all duration-300 ${n === 1 ? 'scale-95 bg-accent' : 'bg-ink'}`}>Nous écrire</span>
          </div>
          <span className="h-[150px] rounded-xl bg-gradient-to-br from-[#DCECF8] to-[#7DBDEB]" />
        </div>
      </Tile>
      <motion.div {...pop(n > 1)} className="absolute -bottom-4 right-4">
        <Tile className="flex items-center gap-2 px-3 py-2 font-medium"><Icon name="mail" className="h-4 w-4 text-accent" /> Nouveau message</Tile>
      </motion.div>
    </div>
  )
}

function Reprise() {
  const [ref, n] = useSteps(4, 1100)
  return (
    <div ref={ref}>
      <Tile className="p-4">
        <p className="font-medium">Reprise du projet</p>
        <ul className="mt-3 space-y-3">
          {['Lire le code existant', 'Corriger les bugs', 'Ajouter ce qui manque', 'Mettre en ligne'].map((t, i) => (
            <li key={t} className="flex items-center gap-3">
              <span className={`grid h-5 w-5 place-items-center rounded-md border transition-colors duration-300 ${n > i ? 'border-accent bg-accent text-white' : 'border-ink/15 text-transparent'}`}><Icon name="check" className="h-3.5 w-3.5" width={3} /></span>
              <span className={`transition-colors duration-300 ${n > i ? 'text-soft line-through decoration-ink/30' : ''}`}>{t}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-line">
          <motion.div className="h-full origin-left rounded-full bg-accent" initial={false} animate={{ scaleX: n / 4 }} transition={{ duration: 0.7, ease }} />
        </div>
      </Tile>
    </div>
  )
}

const VISUALS = { saas: Saas, api: Api, ecom: Ecom, mobile: Mobile, vitrine: Vitrine, reprise: Reprise }

/* Un service sans dessin a lui. */
const Plain = () => (
  <div aria-hidden="true" className="relative grid h-[276px] place-items-center overflow-hidden">
    <span className="paper-grid absolute inset-0" />
    <Tile className="relative grid h-[88px] w-[88px] place-items-center !rounded-[26px] text-accentink"><Icon name="code" className="h-8 w-8" /></Tile>
  </div>
)

export default function ServiceVisual({ name }) {
  const V = VISUALS[name]
  if (!V) return <Plain />
  return (
    <div aria-hidden="true" className="relative h-[276px] overflow-hidden">
      <div className="absolute inset-x-5 top-6 text-[13px] leading-5 sm:inset-x-7 sm:top-7"><V /></div>
    </div>
  )
}
