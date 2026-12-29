import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import Icon from '../ui/icons'
import { ease } from '../components/Reveal'

/*
  La fenetre de l'accueil : le metier, pas les projets (ils ont leur section).
  A gauche le code s'ecrit, a droite l'interface se construit : chaque ligne
  terminee fait apparaitre son morceau. Trois scenes, de la plus simple a la plus complete : le
  site d'un atelier de meubles imagine pour l'exemple, sa boutique, son application.
  Choisir un onglet rejoue cette scene et s'y arrete.
*/

/* --- Le code. `add` : numero du morceau d'apercu que la ligne fait apparaitre.
   Lignes de 42 signes au plus, pour tenir sur un telephone. --- */
const k = (t) => ['k', t] // mot-cle
const s = (t) => ['s', t] // texte entre guillemets
const n = (t) => ['n', t] // nom de composant
const _ = (t) => ['p', t] // le reste

const SCENES = [
  {
    tab: 'Site web',
    file: 'Accueil.jsx',
    code: [
      { t: [k('export default function '), n('Accueil'), _('() {')] },
      { t: [_('  '), k('return'), _(' (')] },
      { t: [_('    <'), n('Page'), _('>')] },
      { t: [_('      <'), n('Menu'), _(' logo='), s('"Atelier Bois"'), _(' />')], add: 1 },
      { t: [_('      <'), n('Titre'), _('>Meubles faits main</'), n('Titre'), _('>')], add: 2 },
      { t: [_('      <'), n('Bouton'), _(' vers='), s('"/devis"'), _(' />')], add: 3 },
      { t: [_('      <'), n('Galerie'), _(' photos={'), s('3'), _('} />')], add: 4 },
      { t: [_('    </'), n('Page'), _('>')] },
      { t: [_('  )')] },
      { t: [_('}')] },
    ],
  },
  {
    tab: 'Boutique',
    file: 'Boutique.jsx',
    code: [
      { t: [k('export default function '), n('Boutique'), _('() {')] },
      { t: [_('  '), k('const'), _(' panier = usePanier()')] },
      { t: [_('  '), k('const'), _(' { meubles } = useCatalogue()')] },
      { t: [_('  '), k('return'), _(' (')] },
      { t: [_('    <'), n('Page'), _('>')] },
      { t: [_('      <'), n('Entete'), _(' panier={panier} />')], add: 1 },
      { t: [_('      <'), n('Filtres'), _(' par='), s('"pièce"'), _(' />')], add: 2 },
      { t: [_('      <'), n('Grille'), _(' articles={meubles} />')], add: 3 },
      { t: [_('      <'), n('Paiement'), _(' mode='), s('"Mobile Money"'), _(' />')], add: 4 },
      { t: [_('    </'), n('Page'), _('>')] },
      { t: [_('  )')] },
      { t: [_('}')] },
    ],
  },
  {
    tab: 'Application',
    file: 'livraison.dart',
    code: [
      { t: [_('Widget build(BuildContext context) {')] },
      { t: [_('  '), k('return'), _(' '), n('Scaffold'), _('(')] },
      { t: [_('    appBar: '), n('Titre'), _('('), s("'Ma livraison'"), _('),')], add: 1 },
      { t: [_('    body: '), n('Column'), _('(children: [')] },
      { t: [_('      '), n('Carte'), _('(suivre: livreur.position),')], add: 2 },
      { t: [_('      '), n('Etapes'), _('(etat: commande.etat),')], add: 3 },
      { t: [_('      '), n('Alerte'), _('('), s("'Votre livreur arrive'"), _('),')], add: 4 },
      { t: [_('    ]),')] },
      { t: [_('  );')] },
      { t: [_('}')] },
    ],
  },
].map((scene) => {
  let at = 0
  const code = scene.code.map((l) => {
    const start = at
    at += l.t.reduce((a, [, txt]) => a + txt.length, 0) + 4 // petite pause en fin de ligne
    return { ...l, start, end: at - 4 }
  })
  return { ...scene, code, length: at }
})

const INK = {
  k: 'text-accentink',
  s: 'text-[#17683F] dark:text-[#7FDCAB]',
  n: 'text-ink',
  p: 'text-soft',
}

function Line({ line, i, pos }) {
  let at = line.start
  const typing = pos >= line.start && pos < line.end + 4
  return (
    <div className="flex">
      <span className="hidden w-9 shrink-0 select-none pr-4 text-right text-soft/50 lg:block">{i + 1}</span>
      <span className="whitespace-pre">
        {line.t.map(([kind, txt], j) => {
          const shown = Math.max(0, Math.min(txt.length, pos - at))
          at += txt.length
          // Le reste de la ligne garde sa place : rien ne bouge pendant la frappe.
          const last = typing && shown < txt.length && shown > 0
          return (
            <span key={j} className={INK[kind]}>
              {txt.slice(0, shown)}
              {last && <span className="absolute h-[1.35em] w-[2px] translate-y-[0.1em] bg-accent" />}
              <span className="opacity-0">{txt.slice(shown)}</span>
            </span>
          )
        })}
      </span>
    </div>
  )
}

/* --- L'apercu --- */

const Piece = ({ on, className = '', children }) => (
  <motion.div initial={false} animate={{ opacity: on ? 1 : 0, y: on ? 0 : 14, scale: on ? 1 : 0.98 }} transition={{ duration: on ? 0.6 : 0.25, ease }} className={className}>
    {children}
  </motion.div>
)

// Trois meubles dessines : fauteuil, lampe, table.
const FURNITURE = {
  fauteuil: (
    <>
      <path d="M28 30q0-10 10-10h24q10 0 10 10v24H28z" fill="#3E8FCB" />
      <path d="M18 46q0-6 6-6t6 6v14h40V46q0-6 6-6t6 6v24q0 4-4 4H22q-4 0-4-4z" fill="#2B6FA6" />
      <path d="M27 74l-3 12M73 74l3 12" stroke="#9A6B43" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  lampe: (
    <>
      <path d="M36 18h28l11 28H25z" fill="#F2C063" />
      <path d="M50 46v36" stroke="#9A6B43" strokeWidth="4" />
      <path d="M34 85q0-5 5-5h22q5 0 5 5z" fill="#9A6B43" />
    </>
  ),
  table: (
    <>
      <rect x="14" y="42" width="72" height="8" rx="4" fill="#B98254" />
      <path d="M24 50l-5 34M76 50l5 34" stroke="#9A6B43" strokeWidth="5" strokeLinecap="round" />
      <path d="M44 42c-3-6-3-10 0-14h12c3 4 3 8 0 14z" fill="#3E8FCB" />
      <path d="M50 28V14M50 22q8-1 9-8M50 24q-8-1-9-7" stroke="#4C9A6A" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
}
const Item = ({ name, className = '' }) => (
  <div className={`grid place-items-center overflow-hidden rounded-xl bg-gradient-to-b from-[#EAF3FA] to-[#CFE4F4] dark:from-[#22384B] dark:to-[#182A3A] ${className}`}>
    <svg viewBox="0 0 100 100" className="h-[78%] max-w-[80%]">{FURNITURE[name]}</svg>
  </div>
)

function Site({ step }) {
  return (
    <div className="flex h-full flex-col">
      <Piece on={step >= 1} className="flex items-center justify-between border-b border-ink/[0.06] pb-3">
        <span className="text-sm font-semibold tracking-[-0.02em]">Atelier Bois</span>
        <span className="flex gap-4 text-xs text-soft"><span>Meubles</span><span>L’atelier</span><span className="hidden sm:inline">Contact</span></span>
      </Piece>
      <Piece on={step >= 2} className="pt-6 text-center">
        <p className="text-balance text-[1.65rem] font-medium leading-[1.08] tracking-[-0.035em] sm:text-[2rem]">Meubles faits main</p>
        <p className="mt-2 text-[13px] text-soft">Dessinés et fabriqués sur mesure.</p>
      </Piece>
      <Piece on={step >= 3} className="pt-4 text-center">
        <span className="inline-flex h-9 items-center rounded-full bg-accent px-4 text-[13px] font-medium text-white dark:text-coal">Demander un devis</span>
      </Piece>
      <Piece on={step >= 4} className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        {['fauteuil', 'lampe', 'table'].map((x) => <Item key={x} name={x} className="h-[104px] sm:h-[140px]" />)}
      </Piece>
    </div>
  )
}

function Shop({ step }) {
  const items = [['fauteuil', 'Fauteuil', '85 000 F'], ['lampe', 'Lampe', '18 000 F'], ['table', 'Table', '60 000 F']]
  return (
    <div className="flex h-full flex-col">
      <Piece on={step >= 1} className="flex items-center justify-between border-b border-ink/[0.06] pb-3">
        <span className="text-sm font-semibold tracking-[-0.02em]">Atelier Bois</span>
        <span className="relative grid h-8 w-8 place-items-center rounded-full bg-muted">
          <Icon name="cart" />
          <motion.span initial={false} animate={{ scale: step >= 4 ? 1 : 0 }} transition={{ duration: 0.4, ease }} className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-accent text-[10px] font-semibold text-white dark:text-coal">2</motion.span>
        </span>
      </Piece>
      <Piece on={step >= 2} className="flex gap-1.5 pt-4 text-xs">
        <span className="rounded-full bg-ink px-3 py-1.5 leading-none text-onink">Salon</span>
        {['Chambre', 'Bureau'].map((x) => <span key={x} className="rounded-full bg-muted px-3 py-1.5 leading-none text-soft">{x}</span>)}
      </Piece>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
        {items.map(([x, name, price], i) => (
          <motion.div key={x} initial={false} animate={{ opacity: step >= 3 ? 1 : 0, y: step >= 3 ? 0 : 14 }} transition={{ duration: 0.55, delay: step >= 3 ? i * 0.09 : 0, ease }}>
            <Item name={x} className="h-[100px] sm:h-[130px]" />
            <p className="mt-2 truncate text-[13px] font-medium">{name}</p>
            <p className="text-xs text-soft">{price}</p>
          </motion.div>
        ))}
      </div>
      <Piece on={step >= 4} className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-ink/[0.06] bg-card p-2 pl-3.5 shadow-tile">
        <span className="min-w-0 text-[13px]"><span className="block font-medium">103 000 F</span><span className="block truncate text-xs text-soft">2 articles</span></span>
        <span className="inline-flex h-9 shrink-0 items-center rounded-full bg-accent px-4 text-[13px] font-medium text-white dark:text-coal">Payer</span>
      </Piece>
    </div>
  )
}

const ROUTE = 'M22 112 C60 112 52 66 96 66 S150 92 178 62 S196 30 214 26'
function App({ step }) {
  return (
    <div className="mx-auto h-[460px] w-[236px] rounded-[36px] border border-ink/[0.08] bg-page p-3 shadow-window">
      <span className="mx-auto block h-[18px] w-16 rounded-full bg-coal dark:bg-black" />
      <Piece on={step >= 1} className="pt-3 text-center text-[13px] font-medium">Ma livraison</Piece>
      <Piece on={step >= 2} className="relative mt-3 h-[132px] overflow-hidden rounded-2xl bg-[#E4EFF7] dark:bg-[#182A3A]">
        <svg viewBox="0 0 236 132" preserveAspectRatio="xMidYMid slice" className="h-full w-full" fill="none">
          <path d="M-5 40h250M-5 92h250M44-5v145M124-5v145M196-5v145" className="stroke-white dark:stroke-white/10" strokeWidth="7" />
          <path d={ROUTE} stroke="#2F86CB" strokeOpacity=".28" strokeWidth="5" strokeLinecap="round" />
          <motion.path d={ROUTE} stroke="#2F86CB" strokeWidth="5" strokeLinecap="round" initial={false} animate={{ pathLength: step >= 4 ? 0.92 : step >= 3 ? 0.6 : step >= 2 ? 0.25 : 0 }} transition={{ duration: 1.4, ease }} />
          <circle cx="214" cy="26" r="8" fill="#0C1118" stroke="#fff" strokeWidth="3" />
        </svg>
      </Piece>
      <Piece on={step >= 3} className="mt-3 space-y-2 text-xs">
        {['Commande préparée', 'En route'].map((x, i) => (
          <span key={x} className="flex items-center gap-2.5">
            <span className={`grid h-[18px] w-[18px] place-items-center rounded-full ${i ? 'bg-accentsoft text-accentink' : 'bg-accent text-white dark:text-coal'}`}><Icon name={i ? 'arrow' : 'check'} className="h-3 w-3" width={3} /></span>
            {x}
          </span>
        ))}
      </Piece>
      <Piece on={step >= 4} className="-mx-8 mt-3 flex items-center gap-2.5 rounded-2xl border border-ink/[0.06] bg-card p-2.5 text-[13px] leading-5 shadow-window">
        <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-accentsoft text-accentink"><Icon name="bell" /></span>
        <span><span className="block font-medium">Votre livreur arrive</span><span className="block text-xs text-soft">Dans 4 minutes</span></span>
      </Piece>
    </div>
  )
}
const VIEWS = [Site, Shop, App]

const TICK = 34 // ms entre deux pas de frappe
const PACE = 2 // signes par pas
const HOLD = 3200 // ms sur l'interface terminee

export default function Workbench() {
  const reduce = useReducedMotion()
  const ref = useRef(null)
  const seen = useInView(ref, { amount: 0.15 })
  const [i, setI] = useState(0)
  const [typed, setTyped] = useState(0)
  const [auto, setAuto] = useState(true)
  const scene = SCENES[i]
  const pos = reduce ? scene.length : typed
  const done = pos >= scene.length
  const step = useMemo(() => scene.code.reduce((a, l) => (l.add && pos >= l.end ? l.add : a), 0), [scene, pos])

  useEffect(() => {
    if (!seen || reduce || done) return
    const t = setInterval(() => setTyped((v) => v + PACE), TICK)
    return () => clearInterval(t)
  }, [seen, reduce, done, i])

  useEffect(() => {
    if (!seen || reduce || !done || !auto) return
    const t = setTimeout(() => {
      setTyped(0)
      setI((v) => (v + 1) % SCENES.length)
    }, HOLD)
    return () => clearTimeout(t)
  }, [seen, reduce, done, auto])

  const pick = (x) => {
    setAuto(false)
    setTyped(0)
    setI(x)
  }
  const View = VIEWS[i]

  return (
    <div ref={ref} className="rounded-[26px] border border-white/60 bg-white/35 p-2 text-left shadow-window backdrop-blur-md dark:border-white/10 dark:bg-white/[0.06] sm:rounded-[30px] sm:p-3">
      <div className="overflow-hidden rounded-[18px] border border-ink/[0.06] bg-muted p-2">
        <div className="flex items-center justify-between gap-2 pb-2">
          <div role="group" aria-label="Ce que je construis" className="flex">
            {SCENES.map((x, j) => (
              <button
                key={x.tab}
                type="button"
                aria-pressed={i === j}
                onClick={() => pick(j)}
                className={`relative h-10 rounded-full px-3 text-[13px] transition-colors duration-300 sm:px-4 ${i === j ? 'font-medium text-ink' : 'text-soft hover:text-ink'}`}
              >
                {i === j && <motion.span layoutId="bench-tab" aria-hidden="true" className="absolute inset-0 rounded-full bg-card shadow-tile" transition={{ duration: 0.4, ease }} />}
                <span className="relative">{x.tab}</span>
              </button>
            ))}
          </div>
          <span aria-hidden="true" className="mr-1.5 hidden items-center gap-2 text-[13px] text-soft min-[380px]:flex">
            <span className={`h-2 w-2 rounded-full transition-colors duration-500 ${done ? 'bg-[#2FB573]' : 'bg-accent motion-safe:animate-pulse'}`} />
            <span className="hidden sm:inline">{done ? 'En ligne' : 'En construction'}</span>
          </span>
        </div>

        <div aria-hidden="true" className="grid gap-2 md:h-[500px] md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="order-last overflow-hidden rounded-[14px] border border-ink/[0.06] bg-card md:order-first">
            <p className="border-b border-ink/[0.06] px-4 py-2.5 font-mono text-xs text-soft">{scene.file}</p>
            <div className="relative min-h-[calc(24em+2rem)] overflow-hidden px-4 py-4 font-mono text-[11px] leading-[2] sm:text-[11.5px] lg:text-[13px]">
              {scene.code.map((l, j) => <Line key={`${i}-${j}`} line={l} i={j} pos={pos} />)}
            </div>
          </div>
          <div className="relative h-[372px] overflow-hidden rounded-[14px] border border-ink/[0.06] bg-card p-4 sm:p-5 md:h-auto">
            <div className={`paper-grid absolute inset-0 transition-opacity duration-700 ${step && i < 2 ? 'opacity-0' : 'opacity-100'}`} />
            <div key={i} className="relative h-full"><View step={step} /></div>
          </div>
        </div>
      </div>
    </div>
  )
}
