import { useEffect, useState, type ReactNode } from 'react'
import Button from '../src/ui/Button'
import Icon from '../src/ui/icons'
import Logo from '../src/ui/Logo'
import LOGOS from '../src/logos.json'
import { api, type Outils, type OutilsData, type Parcours, type ParcoursData, type Services, type ServicesData } from './api'
import { useLeaveGuard, type Route } from './route'
import { Card, Confirm, Failure, field, Move, RemoveRow, Rows, Select, shift, Switch, Text, type TextProps } from './ui'
import { History, Sheet, statusOf, useVersions, type Screen, type Versions } from './versions'

/*
  Services, parcours et outils : trois sections de l'accueil, dans le même écran. Chacune
  a son brouillon et ses versions : publier l'une ne publie pas les autres.
*/
const SECTIONS = [
  { id: 'services', label: 'Services', anchor: 'services' },
  { id: 'parcours', label: 'Parcours', anchor: 'parcours' },
  { id: 'outils', label: 'Outils', anchor: 'expertise' },
] as const
type Section = (typeof SECTIONS)[number]['id']
export const isSection = (section: Route['section']): section is Section => SECTIONS.some((s) => s.id === section)

export default function Sections({ section }: { section: Section }) {
  return section === 'services' ? <ServicesScreen /> : section === 'parcours' ? <JourneyScreen /> : <ToolsScreen />
}

type Parts<C> = [string, (keyof C)[]][]

function Frame<C extends object, D extends Screen<C>>({ section, v, parts, children }: { section: Section; v: Versions<C, D>; parts: Parts<C>; children: (form: C) => ReactNode }) {
  const { label, anchor } = SECTIONS.find((s) => s.id === section)!
  useEffect(() => void (document.title = `${label} — Espace privé`), [label])
  useLeaveGuard(v.dirty)
  return (
    <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-8 sm:px-5 lg:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[2.25rem] font-medium leading-tight tracking-[-0.035em]">{label}</h1>
          <p className="mt-1 min-h-[24px] text-soft">{statusOf(v)}</p>
        </div>
        <Button tone="muted" icon="out" href={`/#${anchor}`} target="_blank" rel="noopener">Voir le site</Button>
      </div>
      <nav aria-label="Savoir-faire" className="mt-5 flex max-w-[420px] rounded-full bg-muted p-1">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`} aria-current={s.id === section ? 'page' : undefined} className={`flex h-10 flex-1 items-center justify-center rounded-full text-sm font-medium transition-colors duration-200 ${s.id === section ? 'bg-card shadow-tile' : 'text-soft hover:text-ink'}`}>
            {s.label}
          </a>
        ))}
      </nav>
      {v.error && <Failure message={v.error} onRetry={() => void v.load()} />}
      {v.data && v.form && (
        <div className="mt-3 grid items-start gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] lg:gap-4">
          <div className="min-w-0">
            <Sheet v={v} label={label} preview={`/?apercu=${section}#${anchor}`}>{children(v.form)}</Sheet>
          </div>
          <div className="min-w-0 rounded-[24px] bg-muted p-2">
            <History data={v.data} parts={parts} busy={v.busy === 'restore'} locked={v.waiting} onRestore={v.restore} />
          </div>
        </div>
      )}
    </main>
  )
}

/* Une liste de fiches repliées : on en ouvre une pour la modifier. `wrong` : le champ à
   corriger, sa fiche s'ouvre toute seule. `first` : une nouvelle fiche se place en tête. */
type ItemsProps<T> = {
  name: string
  legend: string
  one: string
  add: string
  max: number
  items: T[]
  blank: T
  first?: boolean
  wrong?: string
  summary: (item: T) => { title: string; note?: string; off?: boolean }
  onChange: (items: T[]) => void
  children: (item: T, set: (part: Partial<T>) => void, path: string) => ReactNode
}
function Items<T>({ name, legend, one, add, max, items, blank, first, wrong, summary, onChange, children }: ItemsProps<T>) {
  const [open, setOpen] = useState(-1)
  const [seen, setSeen] = useState(wrong)
  if (wrong !== seen) {
    setSeen(wrong)
    if (wrong?.startsWith(`${name}.`)) setOpen(Number(wrong.slice(name.length + 1).split('.')[0]))
  }
  const move = (i: number, by: number) => {
    onChange(shift(items, i, by))
    setOpen((o) => (o === i ? i + by : o === i + by ? i : o))
  }
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div className="flex flex-col gap-2">
        {items.length < max && (
          <div className={first ? '' : 'order-last pt-1'}>
            <Button as="button" type="button" tone="muted" icon="" onClick={() => (onChange(first ? [blank, ...items] : [...items, blank]), setOpen(first ? 0 : items.length))}>
              <Icon name="plus" /> {add}
            </Button>
          </div>
        )}
        {items.map((item, i) => {
          const { title, note, off } = summary(item)
          const path = `${name}.${i}`
          const isOpen = open === i
          return (
            <div key={i} className="rounded-2xl bg-muted">
              <div className="flex items-center gap-1 pr-2">
                <button type="button" aria-expanded={isOpen} aria-controls={`${path}-fiche`} onClick={() => setOpen(isOpen ? -1 : i)} className="flex min-h-[56px] min-w-0 flex-1 items-center gap-3 rounded-2xl py-2 pl-4 text-left">
                  <Icon name="chevron" className={`h-4 w-4 text-soft transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`} />
                  <span className="min-w-0">
                    <span className={`block font-medium leading-snug ${off || !title ? 'text-soft' : ''}`}>{title || `Nouveau : ${one}`}</span>
                    {note && <span className="block text-sm text-soft">{note}</span>}
                  </span>
                </button>
                {items.length > 1 && (
                  <span className="flex shrink-0">
                    <Move icon="up" label={`Monter : ${title || one}`} disabled={i === 0} onClick={() => move(i, -1)} />
                    <Move icon="down" label={`Descendre : ${title || one}`} disabled={i === items.length - 1} onClick={() => move(i, 1)} />
                  </span>
                )}
              </div>
              {isOpen && (
                <div id={`${path}-fiche`} className="space-y-5 px-2 pb-2">
                  <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
                    {children(item, (part) => onChange(items.map((other, j) => (j === i ? { ...other, ...part } : other))), path)}
                    <div className="flex min-h-[44px] flex-wrap items-center gap-x-5 gap-y-2">
                      <Confirm label="Retirer" question={`Retirer ${title ? `« ${title} »` : 'cette fiche'} ?`} verb="Retirer" busy={false} onConfirm={() => (onChange(items.filter((_, j) => j !== i)), setOpen(-1))} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}

/* Un champ de texte qui sait s'il est celui à corriger. */
const texts = (problem: { message: string; field?: string } | null) => (name: string, label: string, value: string, onChange: (value: string) => void, options: Partial<TextProps> = {}) => (
  <Text name={name} label={label} value={value} onChange={onChange} error={problem?.field === name ? problem.message : undefined} {...options} />
)

/* ---------------------------------- Services ---------------------------------- */

type Service = Services['tabs'][number]['items'][number]
const DRAWINGS: [Service['visual'], string][] = [
  ['saas', 'Comptes et tableau de bord'],
  ['api', 'Paiement et notifications'],
  ['ecom', 'Commande qui avance'],
  ['mobile', 'Téléphone'],
  ['vitrine', 'Site qui se construit'],
  ['reprise', 'Liste de corrections'],
  ['', 'Une icône, sans animation'],
]
const NEW_SERVICE: Service = { title: '', desc: '', visual: '', shown: true }
const SERVICES_PARTS: Parts<Services> = [
  ['le titre', ['title']],
  ['les services', ['tabs']],
  ['la collaboration', ['join']],
  ['le déroulé', ['processTitle', 'processText', 'steps']],
]
const servicesRoutes = api.admin.sections.services
const cleanServices = (form: Services): Services => ({
  ...form,
  tabs: form.tabs.map((t) => ({ ...t, items: t.items.filter((s) => s.title.trim() || s.desc.trim()) })),
  steps: form.steps.filter((s) => s.title.trim() || s.text.trim()),
})

function ServicesScreen() {
  const v = useVersions<Services, ServicesData>(servicesRoutes, cleanServices)
  const { set, problem } = v
  const text = texts(problem)
  return (
    <Frame section="services" v={v} parts={SERVICES_PARTS}>
      {(form) => {
        const setTab = (i: number, part: Partial<Services['tabs'][number]>) => set({ tabs: form.tabs.map((t, j) => (j === i ? { ...t, ...part } : t)) })
        const setJoin = (part: Partial<Services['join']>) => set({ join: { ...form.join, ...part } })
        return (
          <>
            <Card title="Titre de la section">{text('title', 'Titre', form.title, (title) => set({ title }), { max: 80 })}</Card>
            {form.tabs.map((tab, i) => (
              <Card key={i} title={`Onglet « ${tab.label.trim() || (i ? 'Indépendants' : 'Entreprises')} »`} text={i ? undefined : 'C’est lui qui s’ouvre en premier.'}>
                <div className="grid gap-5 sm:grid-cols-2">
                  {text(`tabs.${i}.label`, 'Nom de l’onglet', tab.label, (label) => setTab(i, { label }), { max: 40 })}
                  {text(`tabs.${i}.short`, 'Nom court, sur téléphone', tab.short, (short) => setTab(i, { short }), { max: 20, hint: 'Seulement si le nom est long.' })}
                </div>
                {text(`tabs.${i}.intro`, 'Phrase sous le titre', tab.intro, (intro) => setTab(i, { intro }), { max: 300, rows: 2 })}
                <div>
                  <p className="mb-2 text-sm font-medium">Services</p>
                  <Items
                    name={`tabs.${i}.items`}
                    legend={`Services de l’onglet ${tab.label}`}
                    one="service"
                    add="Ajouter un service"
                    max={8}
                    items={tab.items}
                    blank={NEW_SERVICE}
                    wrong={problem?.field}
                    summary={(s) => ({ title: s.title, note: s.shown ? undefined : 'Masqué', off: !s.shown })}
                    onChange={(items) => setTab(i, { items })}
                  >
                    {(s, setItem, path) => (
                      <>
                        <Shown checked={s.shown} onChange={(shown) => setItem({ shown })} />
                        {text(`${path}.title`, 'Nom', s.title, (title) => setItem({ title }), { max: 60, hint: 'C’est aussi le type de projet proposé dans le formulaire de contact.' })}
                        {text(`${path}.desc`, 'Description', s.desc, (desc) => setItem({ desc }), { max: 240, rows: 3 })}
                        <Select id={`p-${path}.visual`} label="Image de la carte" value={s.visual} onChange={(e) => setItem({ visual: e.target.value as Service['visual'] })}>
                          {DRAWINGS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </Select>
                      </>
                    )}
                  </Items>
                </div>
              </Card>
            ))}
            <Card title="Collaboration" text="La carte sombre, à la fin du premier onglet.">
              <Shown checked={form.join.shown} onChange={(shown) => setJoin({ shown })} />
              {text('join.title', 'Titre', form.join.title, (title) => setJoin({ title }), { max: 80 })}
              {text('join.desc', 'Texte', form.join.desc, (desc) => setJoin({ desc }), { max: 240, rows: 3 })}
              {text('join.cta', 'Bouton', form.join.cta, (cta) => setJoin({ cta }), { max: 40 })}
            </Card>
            <Card title="Le déroulé d’un projet">
              {text('processTitle', 'Titre', form.processTitle, (processTitle) => set({ processTitle }), { max: 80 })}
              {text('processText', 'Texte', form.processText, (processText) => set({ processText }), { max: 240, rows: 2 })}
              <Rows
                name="steps"
                legend="Étapes"
                one="étape"
                add="Ajouter une étape"
                max={6}
                columns={[{ key: 'title', label: 'Titre', placeholder: 'On échange', max: 40 }, { key: 'text', label: 'Texte', placeholder: 'Ce qui se passe à cette étape', max: 160, long: true }]}
                items={form.steps}
                wrong={problem?.field}
                onChange={(steps) => set({ steps })}
              />
            </Card>
          </>
        )
      }}
    </Frame>
  )
}

const Shown = ({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) => (
  <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4">
    <span className="text-sm font-medium">Visible sur le site</span>
    <Switch checked={checked} onChange={(e) => onChange(e.target.checked)} />
  </label>
)

/* ---------------------------------- Parcours ---------------------------------- */

type Step = Parcours['steps'][number]
const NEW_STEP: Step = { period: '', title: '', text: '', tags: [], linkLabel: '', linkUrl: '' }
const JOURNEY_PARTS: Parts<Parcours> = [['le titre', ['title', 'text']], ['les étapes', ['steps']]]
const journeyRoutes = api.admin.sections.parcours
const cleanJourney = (form: Parcours): Parcours => ({ ...form, steps: form.steps.filter((s) => [s.period, s.title, s.text, s.linkLabel, s.linkUrl, ...s.tags].some((t) => t.trim())) })

function JourneyScreen() {
  const v = useVersions<Parcours, ParcoursData>(journeyRoutes, cleanJourney)
  const { set, problem } = v
  const text = texts(problem)
  return (
    <Frame section="parcours" v={v} parts={JOURNEY_PARTS}>
      {(form) => (
        <>
          <Card title="Titre de la section">
            {text('title', 'Titre', form.title, (title) => set({ title }), { max: 80 })}
            {text('text', 'Texte', form.text, (value) => set({ text: value }), { max: 240, rows: 2 })}
          </Card>
          <Card title="Étapes" text="La plus récente en haut, comme sur le site : c’est elle qui est ouverte à l’arrivée.">
            <Items name="steps" legend="Étapes" one="étape" add="Ajouter une étape" max={30} first items={form.steps} blank={NEW_STEP} wrong={problem?.field} summary={(s) => ({ title: s.title, note: s.period })} onChange={(steps) => set({ steps })}>
              {(s, setItem, path) => (
                <>
                  <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                    {text(`${path}.period`, 'Quand', s.period, (period) => setItem({ period }), { max: 24, placeholder: '2026' })}
                    {text(`${path}.title`, 'Titre', s.title, (title) => setItem({ title }), { max: 80 })}
                  </div>
                  {text(`${path}.text`, 'Texte', s.text, (value) => setItem({ text: value }), { max: 800, rows: 4 })}
                  <Tags name={`${path}.tags`} value={s.tags} error={problem?.field?.startsWith(`${path}.tags`) ? problem.message : undefined} onChange={(tags) => setItem({ tags })} />
                  <div className="grid gap-5 sm:grid-cols-2">
                    {text(`${path}.linkLabel`, 'Texte du lien', s.linkLabel, (linkLabel) => setItem({ linkLabel }), { max: 60, placeholder: 'grafikart.fr', hint: 'Facultatif.' })}
                    {text(`${path}.linkUrl`, 'Adresse du lien', s.linkUrl, (linkUrl) => setItem({ linkUrl }), { max: 500, placeholder: 'https://' })}
                  </div>
                </>
              )}
            </Items>
          </Card>
        </>
      )}
    </Frame>
  )
}

/* Des mots-clés, tapés à la suite. Le texte garde la virgule qu'on vient d'écrire. */
function Tags({ name, value, error, onChange }: { name: string; value: string[]; error?: string; onChange: (tags: string[]) => void }) {
  const read = (typed: string) => typed.split(',').map((t) => t.trim()).filter(Boolean)
  const [typed, setTyped] = useState(value.join(', '))
  if (read(typed).join() !== value.join()) setTyped(value.join(', '))
  return <Text name={name} label="Mots-clés" value={typed} onChange={(t) => (setTyped(t), onChange(read(t)))} hint="Facultatif. Séparés par des virgules." placeholder="Flutter, Node.js" error={error} />
}

/* ----------------------------------- Outils ----------------------------------- */

type Tool = Outils['rows'][number][number]
const TOOLS_PARTS: Parts<Outils> = [['le titre', ['title', 'text']], ['les outils', ['rows']]]
const toolsRoutes = api.admin.sections.outils
const ROWS = ['Rangée du haut', 'Rangée du milieu', 'Rangée du bas']
const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[^a-z0-9+#]/g, '')
const RESERVE: Tool[] = LOGOS.map(([name, logo]) => ({ name: name!, logo: logo! }))

function ToolsScreen() {
  const v = useVersions<Outils, OutilsData>(toolsRoutes, (form) => form)
  const { set, problem } = v
  const text = texts(problem)
  return (
    <Frame section="outils" v={v} parts={TOOLS_PARTS}>
      {(form) => (
        <>
          <Card title="Titre de la section">
            {text('title', 'Titre', form.title, (title) => set({ title }), { max: 80 })}
            {text('text', 'Texte', form.text, (value) => set({ text: value }), { max: 240, rows: 2 })}
          </Card>
          {form.rows.map((row, i) => (
            <Card key={i} title={ROWS[i]!} text={row.length ? undefined : 'Vide : elle n’apparaît pas sur le site.'}>
              {row.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {row.map((t, k) => (
                    <li key={k} className="flex max-w-full items-center gap-2.5 rounded-2xl bg-muted py-1.5 pl-1.5 pr-1 text-[15px] font-medium">
                      <Logo {...t} />
                      <span className="min-w-0 break-words">{t.name}</span>
                      <RemoveRow label={`Retirer : ${t.name}`} onClick={() => set({ rows: form.rows.map((r, j) => (j === i ? r.filter((_, l) => l !== k) : r)) })} />
                    </li>
                  ))}
                </ul>
              )}
              {row.length < 20 && <AddTool id={`outil-${i}`} used={form.rows.flat()} onAdd={(tool) => set({ rows: form.rows.map((r, j) => (j === i ? [...r, tool] : r)) })} />}
            </Card>
          ))}
        </>
      )}
    </Frame>
  )
}

/* On tape un nom : les logos connus se proposent. Un outil sans logo porte ses initiales. */
function AddTool({ id, used, onAdd }: { id: string; used: Tool[]; onAdd: (tool: Tool) => void }) {
  const [name, setName] = useState('')
  const typed = name.trim().replace(/\s+/g, ' ')
  const wanted = plain(typed)
  const taken = new Set(used.map((t) => plain(t.name)))
  const found = wanted ? RESERVE.filter((t) => plain(t.name).includes(wanted) && !taken.has(plain(t.name))).sort((a, b) => Number(plain(b.name).startsWith(wanted)) - Number(plain(a.name).startsWith(wanted))).slice(0, 6) : []
  const exact = found.find((t) => plain(t.name) === wanted)
  const guess = exact ?? found.find((t) => plain(t.name).startsWith(wanted)) // ce que choisit la touche Entrée
  const already = !!wanted && taken.has(wanted)
  const add = (tool: Tool) => {
    onAdd(tool)
    setName('')
    document.getElementById(id)?.focus()
  }
  const chip = 'flex items-center gap-2.5 rounded-2xl bg-muted py-1.5 pl-1.5 pr-4 text-left text-[15px] font-medium transition-colors duration-200 hover:bg-line'
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">Ajouter un outil</label>
      <input
        id={id}
        value={name}
        maxLength={30}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="Laravel, Stripe, Kubernetes…"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return
          e.preventDefault()
          if (typed && !already) add(guess ?? { name: typed, logo: '' })
        }}
        className={`${field} h-11`}
      />
      {typed && (
        <div className="mt-3 flex flex-wrap gap-2">
          {found.map((t) => (
            <button key={t.name} type="button" onClick={() => add(t)} className={chip}>
              <Logo {...t} />
              {t.name}
            </button>
          ))}
          {!exact && !already && (
            <button type="button" onClick={() => add({ name: typed, logo: '' })} className={chip}>
              <Logo name={typed} logo="" />
              {typed}, sans logo
            </button>
          )}
        </div>
      )}
      <p role="status" className="text-sm text-soft">{already ? <span className="mt-3 block">Cet outil est déjà dans la liste.</span> : null}</p>
    </div>
  )
}
