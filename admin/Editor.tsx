import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import Cover from '../src/components/Cover'
import { content } from '../src/content'
import Button from '../src/ui/Button'
import Icon from '../src/ui/icons'
import { api, ApiError, call, messageOf, type Projet } from './api'
import { uploadImage } from './images'
import { askBeforeLeaving } from './route'
import { field, Move, Thumb } from './ui'

/* Ce qu'on modifie. Les listes simples se tapent comme du texte. */
const TEXTS = ['name', 'slug', 'pitch', 'category', 'year', 'badge', 'image', 'context', 'need', 'work', 'result', 'role', 'duration', 'stage', 'part', 'install', 'similar'] as const
type TextKey = (typeof TEXTS)[number]
type Form = Pick<Projet, TextKey | 'featured' | 'links' | 'shots'> & { points: string; tags: string }

const formOf = (p: Projet): Form => ({ ...p, points: p.points.join('\n'), tags: p.tags.join(', ') })
const list = (text: string, separator: RegExp) => text.split(separator).map((s) => s.trim()).filter(Boolean)

/* Seulement ce qui a changé : l'enregistrement ne touche à rien d'autre. */
function changesOf(form: Form, item: Projet) {
  const all = {
    ...(Object.fromEntries(TEXTS.map((k) => [k, form[k]])) as Pick<Form, TextKey>),
    featured: form.featured,
    points: list(form.points, /\n/),
    tags: list(form.tags, /[,\n]/),
    links: form.links.filter((l) => l.label.trim() || l.url.trim()),
    shots: form.shots,
  }
  return Object.fromEntries(Object.entries(all).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(item[k as keyof Projet]))) as Partial<typeof all>
}

type Props = { item: Projet; onChange: (item: Projet) => void; onRemove: () => void }
type Problem = { message: string; field?: string }

export default function Editor({ item, onChange, onRemove }: Props) {
  const [form, setForm] = useState(() => formOf(item))
  const [busy, setBusy] = useState<'' | 'save' | 'publish' | 'hide' | 'remove'>('')
  const [uploads, setUploads] = useState(0) // images en cours d'envoi
  const [problem, setProblem] = useState<Problem | null>(null)
  const [saved, setSaved] = useState(false)
  const [asking, setAsking] = useState(false)
  const root = useRef<HTMLElement>(null)

  const online = item.status === 'publie'
  const changes = changesOf(form, item)
  const dirty = Object.keys(changes).length > 0 || uploads > 0

  const set = (part: Partial<Form> | ((f: Form) => Partial<Form>)) => {
    setSaved(false)
    setForm((f) => ({ ...f, ...(typeof part === 'function' ? part(f) : part) }))
    setProblem((p) => (p?.field && typeof part === 'object' && p.field.split('.')[0]! in part ? null : p))
  }

  // Partir avec des modifications non enregistrées : on demande.
  useEffect(() => {
    if (!dirty) return
    askBeforeLeaving(() => confirm('Quitter sans enregistrer vos modifications ?'))
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', onUnload)
    return () => {
      askBeforeLeaving(null)
      removeEventListener('beforeunload', onUnload)
    }
  }, [dirty])

  const send = async (what: 'save' | 'publish' | 'hide') => {
    if (busy || uploads) return
    const json = { ...changes, ...(what === 'publish' && { status: 'publie' as const }), ...(what === 'hide' && { status: 'brouillon' as const }) }
    if (!Object.keys(json).length) return
    setBusy(what)
    setProblem(null)
    try {
      const { item: fresh } = await call(api.admin.projects[':id'].$patch({ param: { id: String(item.id) }, json }))
      setForm(formOf(fresh))
      setSaved(true)
      onChange(fresh)
    } catch (e) {
      setProblem({ message: messageOf(e), field: e instanceof ApiError ? e.field : undefined })
      if (e instanceof ApiError && e.field) root.current?.querySelector<HTMLElement>(`[name="${CSS.escape(e.field)}"]`)?.focus()
    } finally {
      setBusy('')
    }
  }
  const remove = async () => {
    setBusy('remove')
    try {
      await call(api.admin.projects[':id'].$delete({ param: { id: String(item.id) } }))
      askBeforeLeaving(null)
      onRemove()
    } catch (e) {
      setProblem({ message: messageOf(e) })
      setBusy('')
    }
  }

  // L'une après l'autre : les captures gardent l'ordre choisi.
  const upload = async (files: File[], done: (image: { src: string; w: number; h: number }) => void) => {
    setUploads((n) => n + 1)
    setProblem(null)
    try {
      for (const file of files) done(await uploadImage(file))
    } catch (e) {
      setProblem({ message: e instanceof Error ? e.message : messageOf(e) })
    } finally {
      setUploads((n) => n - 1)
    }
  }

  const text = (name: TextKey | 'points' | 'tags', label: string, options: Partial<TextProps> = {}) => (
    <Text name={name} label={label} value={form[name]} onChange={(v) => set({ [name]: v })} error={problem?.field === name ? problem.message : undefined} {...options} />
  )

  return (
    <article ref={root} className="rounded-[24px] bg-muted p-2">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-3 pb-4 pt-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="break-words text-[1.75rem] font-medium leading-tight tracking-[-0.03em]">{item.name}</h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-ink/75">
            <span aria-hidden="true" className={`h-2 w-2 rounded-full ${online ? 'bg-[#2FB573]' : 'bg-soft/50'}`} />
            {online ? 'En ligne' : 'Brouillon, visible par vous seul'}
          </p>
        </div>
        <Button tone="white" icon="out" href={`/projets/${item.slug}`} target="_blank" rel="noopener">{online ? 'Voir la page' : 'Voir l’aperçu'}</Button>
      </header>

      <div className="space-y-2">
        <Card title="L’essentiel">
          {text('name', 'Nom', { max: 80 })}
          {text('pitch', 'Résumé', { max: 300, rows: 3, hint: 'Une ou deux phrases, sur la carte et en haut de la page.' })}
          <div className="grid gap-5 sm:grid-cols-3">
            {text('category', 'Catégorie', { max: 60, placeholder: 'Mobile · Plateforme' })}
            {text('year', 'Année', { max: 20 })}
            {text('badge', 'Étiquette', { max: 40, placeholder: 'En ligne' })}
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Image principale</p>
            <div className="flex flex-wrap items-center gap-4">
              <div className="w-full max-w-[260px] overflow-hidden rounded-2xl ring-1 ring-ink/[0.08]">{form.image ? <Cover p={{ ...item, image: form.image }} eager /> : <Thumb p={{ ...item, name: form.name, image: '' }} />}</div>
              <div className="flex flex-wrap gap-2">
                <FileButton label={form.image ? 'Changer l’image' : 'Choisir une image'} onFiles={(files) => void upload(files.slice(0, 1), ({ src }) => set({ image: src }))} />
                {form.image && <Button as="button" type="button" tone="muted" icon="" onClick={() => set({ image: '' })}>Retirer</Button>}
              </div>
            </div>
            <p className="mt-2.5 text-sm text-soft">Format 3:2 de préférence. Elle est allégée toute seule avant l’envoi.</p>
          </div>
        </Card>

        <Card title="Sur l’accueil">
          <label className="flex cursor-pointer items-start gap-4">
            <input type="checkbox" checked={form.featured} onChange={(e) => set({ featured: e.target.checked })} className="peer sr-only" />
            <span aria-hidden="true" className="relative mt-0.5 h-7 w-12 shrink-0 rounded-full bg-line transition-colors duration-200 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform after:duration-200 peer-checked:bg-accent peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2" />
            <span>
              <span className="block font-medium">Mettre en avant</span>
              <span className="mt-0.5 block text-pretty text-sm text-soft">Une grande carte, avec l’étiquette et les points clés. Sinon, une petite carte dans « Et aussi ».</span>
            </span>
          </label>
          {text('points', 'Points clés', { rows: 3, hint: 'Un par ligne, trois de préférence.' })}
        </Card>

        <Card title="La page du projet" text="Une partie laissée vide n’apparaît pas.">
          {text('context', 'Client ou contexte', { max: 120 })}
          {text('need', 'Le besoin', { max: 3000, rows: 4, hint: 'Le problème de départ, avec les mots du client.' })}
          {text('work', 'Ce que j’ai fait', { max: 6000, rows: 6 })}
          {text('result', 'Le résultat', { max: 3000, rows: 4, hint: 'Ce qui a changé depuis. Seulement des faits vérifiables.' })}
          <Shots items={form.shots} onChange={(shots) => set({ shots })} onFiles={(files) => void upload(files.slice(0, 10 - form.shots.length), (image) => set((f) => ({ shots: [...f.shots, { ...image, alt: '' }] })))} />
        </Card>

        <Card title="Ma participation">
          <div className="grid gap-5 sm:grid-cols-3">
            {text('role', 'Rôle', { max: 80, placeholder: 'Développé seul' })}
            {text('duration', 'Durée', { max: 60 })}
            {text('stage', 'État du projet', { max: 80 })}
          </div>
          {text('part', 'En détail', { max: 3000, rows: 3 })}
        </Card>

        <Card title="Outils et liens">
          {text('tags', 'Outils', { hint: 'Séparés par des virgules.' })}
          <Links items={form.links} problem={problem} onChange={(links) => set({ links })} />
          {text('install', 'Commande d’installation', { max: 200, placeholder: 'npm i mon-outil', hint: 'Seulement pour un outil de développeur.' })}
          <div>
            <label htmlFor="p-similar" className="mb-2 block text-sm font-medium">Bouton « Le même pour moi »</label>
            <div className="relative">
              <select id="p-similar" name="similar" value={form.similar} onChange={(e) => set({ similar: e.target.value })} className={`${field} h-11 appearance-none pr-11`}>
                <option value="">Pas de bouton</option>
                {[...new Set([...content.contact.types, form.similar])].filter(Boolean).map((t: string) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <Icon name="chevron" className="pointer-events-none absolute right-4 top-3.5 h-4 w-4 rotate-90 text-soft" />
            </div>
            <p className="mt-2 text-sm text-soft">Le type de projet choisi d’avance dans le formulaire de contact.</p>
          </div>
        </Card>

        <Card title="Adresse de la page">
          {item.publishedAt ? (
            <p className="text-pretty text-[15px] leading-relaxed text-soft">
              <span className="break-all font-medium text-ink">/projets/{item.slug}</span>
              <br />
              Elle ne change plus depuis la première publication, pour que les liens déjà envoyés marchent toujours.
            </p>
          ) : (
            text('slug', 'Après /projets/', { max: 60, hint: 'En minuscules, sans accent ni espace. Elle sera figée à la première publication.' })
          )}
        </Card>
      </div>

      <div className="flex min-h-[44px] flex-wrap items-center gap-x-5 gap-y-2 px-3 pb-3 pt-5 sm:px-5">
        {asking ? (
          <>
            <span className="text-sm font-medium">Supprimer définitivement ?</span>
            <span className="flex gap-2">
              <button type="button" disabled={!!busy} onClick={() => void remove()} className="h-11 rounded-full bg-danger px-5 text-sm font-medium text-white dark:text-coal">Supprimer</button>
              <Button as="button" type="button" tone="white" icon="" autoFocus onClick={() => setAsking(false)}>Annuler</Button>
            </span>
          </>
        ) : (
          <>
            {online && (
              <button type="button" disabled={!!busy} onClick={() => void send('hide')} className="h-11 text-sm font-medium text-ink underline-offset-4 hover:underline">
                {busy === 'hide' ? 'Un instant…' : 'Retirer du site'}
              </button>
            )}
            <button type="button" onClick={() => setAsking(true)} className="h-11 text-sm font-medium text-danger underline-offset-4 hover:underline">Supprimer ce projet</button>
          </>
        )}
      </div>

      <div className={`sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-10 rounded-[20px] bg-night p-2 text-white shadow-window ${online && !dirty && !saved && !problem ? 'hidden' : ''}`}>
        {problem && <p role="alert" className="px-3 pb-2.5 pt-1.5 text-pretty text-sm font-medium text-[#FFB3AC]">{problem.message}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" className="min-w-0 flex-1 truncate px-3 text-sm text-white/70">
            {uploads ? 'Envoi de l’image…' : dirty ? 'Non enregistré' : saved ? 'Enregistré' : ''}
          </span>
          <button type="button" aria-disabled={!dirty || !!busy || !!uploads} onClick={() => void send('save')} className={`${bar} ${online ? 'bg-white text-coal' : 'bg-white/[0.12] text-white'}`}>
            {busy === 'save' ? 'Enregistrement…' : 'Enregistrer'}
          </button>
          {!online && (
            <button type="button" aria-disabled={!!busy || !!uploads} onClick={() => void send('publish')} className={`${bar} bg-white text-coal`}>
              {busy === 'publish' ? 'Publication…' : 'Publier'}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

const bar = 'h-11 shrink-0 rounded-full px-5 text-sm font-medium transition-opacity duration-200 hover:opacity-85 aria-disabled:cursor-default aria-disabled:opacity-40'

const Card = ({ title, text, children }: { title: string; text?: string; children: ReactNode }) => (
  <section className="rounded-[18px] bg-card p-5 shadow-tile sm:p-7">
    <h3 className="text-lg font-medium tracking-[-0.02em]">{title}</h3>
    {text && <p className="mt-1 text-sm text-soft">{text}</p>}
    <div className="mt-5 space-y-5">{children}</div>
  </section>
)

type TextProps = { name: string; label: string; value: string; onChange: (value: string) => void; max?: number; rows?: number; hint?: string; placeholder?: string; error?: string }

function Text({ name, label, value, onChange, max, rows, hint, placeholder, error }: TextProps) {
  // La zone grandit avec son texte : rien n'est jamais caché.
  const area = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const fit = () => {
      const el = area.current
      if (!el) return
      const top = scrollY
      el.style.height = 'auto'
      el.style.height = `${el.scrollHeight}px`
      if (scrollY !== top) scrollTo(scrollX, top)
    }
    fit()
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [value])
  const id = `p-${name}`
  const note = error ?? hint
  const near = max && value.length > max * 0.8 // le compte n'aide qu'en approchant de la limite
  const props = {
    id,
    name,
    value,
    placeholder,
    maxLength: max,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
    'aria-invalid': error ? true : undefined,
    'aria-describedby': note ? `${id}-note` : undefined,
  }
  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor={id} className="font-medium">{label}</label>
        {near && <span className="tabular-nums text-soft">{value.length} / {max}</span>}
      </div>
      {rows ? <textarea {...props} ref={area} rows={rows} className={`${field} resize-none overflow-hidden py-3 leading-relaxed`} /> : <input {...props} className={`${field} h-11`} />}
      {note && <p id={`${id}-note`} className={`mt-2 text-pretty text-sm ${error ? 'font-medium text-danger' : 'text-soft'}`}>{note}</p>}
    </div>
  )
}

function FileButton({ label, multiple, onFiles }: { label: string; multiple?: boolean; onFiles: (files: File[]) => void }) {
  return (
    <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-muted px-5 text-sm font-medium transition-colors duration-200 focus-within:ring-2 focus-within:ring-accent hover:bg-line">
      <input
        type="file"
        // Ces formats précis : l'iPhone convertit alors lui-même ses photos HEIC.
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])])
          e.target.value = '' // pour pouvoir reprendre le même fichier
        }}
        className="sr-only"
      />
      <Icon name="plus" />
      {label}
    </label>
  )
}

/* Déplace un élément d'une liste. */
const shift = <T,>(all: T[], from: number, by: number): T[] => {
  const next = [...all]
  next.splice(from + by, 0, ...next.splice(from, 1))
  return next
}
const RemoveRow = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="grid h-11 w-9 shrink-0 place-items-center rounded-full text-soft transition-colors duration-200 hover:text-danger">
    <Icon name="close" />
  </button>
)

function Shots({ items, onChange, onFiles }: { items: Form['shots']; onChange: (items: Form['shots']) => void; onFiles: (files: File[]) => void }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">Captures</legend>
      <ul className="space-y-2">
        {items.map((s, i) => (
          <li key={s.src} className="flex items-center gap-2 rounded-2xl bg-muted p-2">
            <span className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-line"><img src={s.src} alt="" className="absolute inset-0 h-full w-full object-cover" /></span>
            <input aria-label={`Légende de la capture ${i + 1}`} placeholder="Légende (facultatif)" maxLength={120} value={s.alt} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))} className={`${field} h-11 min-w-0 flex-1 !bg-card`} />
            <span className="flex shrink-0">
              <span className="hidden sm:flex">
                <Move icon="up" label={`Monter la capture ${i + 1}`} disabled={i === 0} onClick={() => onChange(shift(items, i, -1))} />
                <Move icon="down" label={`Descendre la capture ${i + 1}`} disabled={i === items.length - 1} onClick={() => onChange(shift(items, i, 1))} />
              </span>
              <RemoveRow label={`Retirer la capture ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))} />
            </span>
          </li>
        ))}
      </ul>
      {items.length < 10 && <div className={items.length ? 'mt-3' : ''}><FileButton multiple label="Ajouter des captures" onFiles={onFiles} /></div>}
    </fieldset>
  )
}

function Links({ items, problem, onChange }: { items: Form['links']; problem: Problem | null; onChange: (items: Form['links']) => void }) {
  const edit = (i: number, part: Partial<Form['links'][number]>) => onChange(items.map((l, j) => (j === i ? { ...l, ...part } : l)))
  const wrong = (name: string) => (problem?.field === name ? { 'aria-invalid': true as const } : {})
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">Liens</legend>
      <ul className="space-y-2">
        {items.map((l, i) => (
          <li key={i} className="flex items-center gap-2 rounded-2xl bg-muted p-2">
            <span className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,4fr)]">
              <input name={`links.${i}.label`} aria-label={`Nom du lien ${i + 1}`} placeholder="Nom : Voir le site" maxLength={40} value={l.label} onChange={(e) => edit(i, { label: e.target.value })} className={`${field} h-11 !bg-card`} {...wrong(`links.${i}.label`)} />
              <input name={`links.${i}.url`} aria-label={`Adresse du lien ${i + 1}`} placeholder="https://" inputMode="url" autoCapitalize="none" spellCheck={false} maxLength={500} value={l.url} onChange={(e) => edit(i, { url: e.target.value })} className={`${field} h-11 !bg-card`} {...wrong(`links.${i}.url`)} />
            </span>
            <RemoveRow label={`Retirer le lien ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))} />
          </li>
        ))}
      </ul>
      {items.length < 6 && (
        <Button as="button" type="button" tone="muted" icon="" onClick={() => onChange([...items, { label: '', url: '' }])} className={items.length ? 'mt-3' : ''}>
          <Icon name="plus" /> Ajouter un lien
        </Button>
      )}
    </fieldset>
  )
}
