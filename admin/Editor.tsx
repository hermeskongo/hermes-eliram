import { useEffect, useRef, useState } from 'react'
import Cover from '../src/components/Cover'
import { content, projectTypes } from '../src/content'
import Button from '../src/ui/Button'
import { api, ApiError, call, messageOf, type Projet } from './api'
import { uploadImage } from './files'
import { askBeforeLeaving, useLeaveGuard } from './route'
import { barButton, Card, field, FileButton, Move, Remove, RemoveRow, Rows, Select, shift, Switch, Text, Thumb, type TextProps } from './ui'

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
  const root = useRef<HTMLElement>(null)
  // Les choix du formulaire de contact : ils suivent les services en ligne.
  const [types, setTypes] = useState<string[]>(content.contact.types)
  useEffect(() => void call(api.common.$get()).then(({ sections }) => sections && setTypes(projectTypes(sections.services)), () => {}), [])

  const online = item.status === 'publie'
  const changes = changesOf(form, item)
  const dirty = Object.keys(changes).length > 0 || uploads > 0

  const set = (part: Partial<Form> | ((f: Form) => Partial<Form>)) => {
    setSaved(false)
    setForm((f) => ({ ...f, ...(typeof part === 'function' ? part(f) : part) }))
    setProblem((p) => (p?.field && typeof part === 'object' && p.field.split('.')[0]! in part ? null : p))
  }

  useLeaveGuard(dirty)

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
            <span className="mt-0.5 flex"><Switch checked={form.featured} onChange={(e) => set({ featured: e.target.checked })} /></span>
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
          <Rows
            name="links"
            legend="Liens"
            one="lien"
            max={6}
            columns={[{ key: 'label', label: 'Nom', placeholder: 'Nom : Voir le site', max: 40 }, { key: 'url', label: 'Adresse', placeholder: 'https://', max: 500, url: true }]}
            items={form.links}
            wrong={problem?.field}
            onChange={(links) => set({ links })}
          />
          {text('install', 'Commande d’installation', { max: 200, placeholder: 'npm i mon-outil', hint: 'Seulement pour un outil de développeur.' })}
          <Select id="p-similar" name="similar" label="Bouton « Le même pour moi »" hint="Le type de projet choisi d’avance dans le formulaire de contact." value={form.similar} onChange={(e) => set({ similar: e.target.value })}>
            <option value="">Pas de bouton</option>
            {[...new Set([...types, form.similar])].filter(Boolean).map((t: string) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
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
        {online && (
          <button type="button" disabled={!!busy} onClick={() => void send('hide')} className="h-11 text-sm font-medium text-ink underline-offset-4 hover:underline">
            {busy === 'hide' ? 'Un instant…' : 'Retirer du site'}
          </button>
        )}
        <Remove label="Supprimer ce projet" busy={!!busy} onRemove={() => void remove()} />
      </div>

      <div className={`sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-10 rounded-[20px] bg-night p-2 text-white shadow-window ${online && !dirty && !saved && !problem ? 'hidden' : ''}`}>
        {problem && <p role="alert" className="px-3 pb-2.5 pt-1.5 text-pretty text-sm font-medium text-[#FFB3AC]">{problem.message}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" className="min-w-0 flex-1 truncate px-3 text-sm text-white/70">
            {uploads ? 'Envoi de l’image…' : dirty ? 'Non enregistré' : saved ? 'Enregistré' : ''}
          </span>
          <button type="button" aria-disabled={!dirty || !!busy || !!uploads} onClick={() => void send('save')} className={`${barButton} ${online ? 'bg-white text-coal' : 'bg-white/[0.12] text-white'}`}>
            {busy === 'save' ? 'Enregistrement…' : 'Enregistrer'}
          </button>
          {!online && (
            <button type="button" aria-disabled={!!busy || !!uploads} onClick={() => void send('publish')} className={`${barButton} bg-white text-coal`}>
              {busy === 'publish' ? 'Publication…' : 'Publier'}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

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
