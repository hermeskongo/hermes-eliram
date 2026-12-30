import { useRef, useState } from 'react'
import ReviewCard from '../src/components/ReviewCard'
import { WhatsAppGlyph } from '../src/components/WhatsApp'
import Button from '../src/ui/Button'
import { api, ApiError, call, messageOf, type Avis, type Projet } from './api'
import { longDate } from './dates'
import { askBeforeLeaving, useLeaveGuard } from './route'
import { barButton, Card, Remove, Select, Switch, Text, type TextProps } from './ui'

/* Où en est un avis. « À valider » : le client a répondu, il n'attend plus que vous. */
export function stateOf(r: Avis): { id: 'online' | 'waiting' | 'new' | 'hidden'; label: string; dot: string } {
  if (r.status === 'publie') return { id: 'online', label: 'Visible', dot: 'bg-[#2FB573]' }
  if (r.token && !r.answeredAt) return { id: 'waiting', label: 'En attente du client', dot: 'bg-[#E0A02B]' }
  // Le client a répondu et rien n'a bougé depuis : vous ne l'avez pas encore traité.
  if (r.token && r.answeredAt === r.updatedAt) return { id: 'new', label: 'À valider', dot: 'bg-accent' }
  return { id: 'hidden', label: 'Masqué', dot: 'bg-soft/50' }
}

const KEYS = ['quote', 'pull', 'lang', 'rating', 'author', 'company', 'detail', 'sourceLabel', 'sourceUrl', 'projectId'] as const
type Form = Pick<Avis, (typeof KEYS)[number]>
type TextKey = 'quote' | 'pull' | 'author' | 'company' | 'detail' | 'sourceLabel' | 'sourceUrl'

const formOf = (r: Avis) => Object.fromEntries(KEYS.map((k) => [k, r[k]])) as Form
const changesOf = (form: Form, item: Avis) => Object.fromEntries(KEYS.filter((k) => form[k] !== item[k]).map((k) => [k, form[k]])) as Partial<Form>

/* Les phrases de l'avis assez courtes pour servir de titre. */
const sentences = (quote: string) => [...new Set((quote.match(/[^.!?\n]+[.!?]*/g) ?? []).map((s) => s.trim()).filter((s) => s.length >= 8 && s.length <= 110))].slice(0, 6)

const MESSAGE = {
  fr: (name: string, link: string) => `Bonjour ${name}, c’est Hermès. Pouvez-vous me laisser un petit avis sur notre travail ? Ce lien est rien que pour vous, deux minutes suffisent : ${link}\nMerci beaucoup !`,
  en: (name: string, link: string) => `Hi ${name}, it’s Hermès. Could you leave me a short review about our work together? This link is just for you and takes two minutes: ${link}\nThank you so much!`,
}

type Props = { item: Avis; projects: Projet[]; onChange: (item: Avis) => void; onRemove: () => void }

export default function ReviewEditor({ item, projects, onChange, onRemove }: Props) {
  const [form, setForm] = useState(() => formOf(item))
  const [busy, setBusy] = useState<'' | 'save' | 'show' | 'link' | 'remove'>('')
  const [problem, setProblem] = useState<{ message: string; field?: string } | null>(null)
  const [saved, setSaved] = useState(false)
  const root = useRef<HTMLElement>(null)

  const state = stateOf(item)
  const online = item.status === 'publie'
  const invited = !!item.token
  const changes = changesOf(form, item)
  const dirty = Object.keys(changes).length > 0
  useLeaveGuard(dirty)

  const set = (part: Partial<Form>) => {
    setSaved(false)
    setForm((f) => ({ ...f, ...part }))
    setProblem((p) => (p?.field && p.field in part ? null : p))
  }
  /* Lance un envoi et montre ce qui s'est mal passé, au bon endroit. */
  const run = async (what: typeof busy, action: () => Promise<{ item: Avis }>) => {
    if (busy) return
    setBusy(what)
    setProblem(null)
    try {
      const { item: fresh } = await action()
      setForm(formOf(fresh))
      setSaved(what === 'save')
      onChange(fresh)
    } catch (e) {
      const at = e instanceof ApiError ? e.field : undefined
      setProblem({ message: messageOf(e), field: at })
      if (at) root.current?.querySelector<HTMLElement>(`[name="${CSS.escape(at)}"]`)?.focus()
    } finally {
      setBusy('')
    }
  }
  const param = { id: String(item.id) }
  const patch = (json: Partial<Form> & { status?: Avis['status'] }) => call(api.admin.reviews[':id'].$patch({ param, json }))
  const remove = async () => {
    setBusy('remove')
    try {
      await call(api.admin.reviews[':id'].$delete({ param }))
      askBeforeLeaving(null)
      onRemove()
    } catch (e) {
      setProblem({ message: messageOf(e) })
      setBusy('')
    }
  }

  const text = (name: TextKey, label: string, options: Partial<TextProps> = {}) => (
    <Text name={name} label={label} value={form[name]} onChange={(v) => set({ [name]: v })} error={problem?.field === name ? problem.message : undefined} {...options} />
  )
  const project = projects.find((p) => p.id === form.projectId)

  return (
    <article ref={root} className="rounded-[24px] bg-muted p-2">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-3 pb-4 pt-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="break-words text-[1.75rem] font-medium leading-tight tracking-[-0.03em]">{item.author}</h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-ink/75">
            <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${state.dot}`} />
            {state.label}
          </p>
        </div>
        {(form.quote || online) && (
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm font-medium">
            Afficher sur le site
            <Switch checked={online} disabled={!!busy} onChange={() => void run('show', () => patch({ ...changes, status: online ? 'brouillon' : 'publie' }))} />
          </label>
        )}
      </header>

      <div className="space-y-2">
        {invited && <LinkCard item={item} busy={busy === 'link'} locked={dirty} onRenew={() => void run('link', () => call(api.admin.reviews[':id'].link.$post({ param })))} />}

        {(!invited || item.quote) && (
          <Card title="L’avis" text={invited ? 'Ces mots sont ceux du client : ils ne se modifient pas ici.' : undefined}>
            {invited ? (
              <blockquote lang={item.lang} className="whitespace-pre-line text-pretty break-words border-l-2 border-accent pl-4 leading-relaxed">{item.quote}</blockquote>
            ) : (
              text('quote', 'Texte', { max: 3000, rows: 5, hint: 'Tel qu’il a été écrit, dans sa langue.' })
            )}
            {text('pull', 'Titre de la carte', { max: 160, hint: 'Quelques mots pris dans l’avis. Laissé vide, la carte montre directement le texte.' })}
            <Suggestions quote={form.quote} value={form.pull} onPick={(pull) => set({ pull })} />
            <div className="grid gap-5 sm:grid-cols-2">
              {!invited && (
                <Select id="r-rating" label="Note" value={form.rating} onChange={(e) => set({ rating: Number(e.target.value) })}>
                  <option value={0}>Pas de note</option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} sur 5</option>
                  ))}
                </Select>
              )}
              <LangSelect id="r-lang" label="Langue" value={form.lang} onChange={(lang) => set({ lang })} />
            </div>
          </Card>
        )}

        <Card title="Le client">
          <div className="grid gap-5 sm:grid-cols-2">
            {text('author', 'Nom', { max: 80 })}
            {text('company', 'Entreprise', { max: 80 })}
          </div>
          {text('detail', 'Sous le nom', { max: 100, placeholder: 'Client · Upwork · Août 2026' })}
          <ProjectSelect id="r-project" projects={projects} value={String(form.projectId ?? '')} onChange={(v) => set({ projectId: Number(v) || null })} hint="L’avis s’affiche aussi sur la page de ce projet." />
        </Card>

        {!invited && (
          <Card title="D’où il vient" text="Un lien vers l’avis d’origine, pour qu’on puisse vérifier.">
            <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,4fr)]">
              {text('sourceLabel', 'Nom du lien', { max: 40, placeholder: 'Profil Upwork' })}
              {text('sourceUrl', 'Adresse', { max: 500, placeholder: 'https://' })}
            </div>
          </Card>
        )}

        {form.quote.trim() && (
          <Card title="Aperçu">
            <div className="flex flex-col rounded-[28px] bg-muted p-6 sm:p-9">
              <ReviewCard t={{ ...form, quote: form.quote.trim(), project: project?.status === 'publie' ? project : null }} />
            </div>
          </Card>
        )}
      </div>

      <div className="flex min-h-[44px] flex-wrap items-center gap-x-5 gap-y-2 px-3 pb-3 pt-5 sm:px-5">
        <Remove label={item.quote || !invited ? 'Supprimer cet avis' : 'Supprimer cette demande'} busy={!!busy} onRemove={() => void remove()} />
      </div>

      <div className={`sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-10 rounded-[20px] bg-night p-2 text-white shadow-window ${!dirty && !saved && !problem ? 'hidden' : ''}`}>
        {problem && <p role="alert" className="px-3 pb-2.5 pt-1.5 text-pretty text-sm font-medium text-[#FFB3AC]">{problem.message}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" className="min-w-0 flex-1 truncate px-3 text-sm text-white/70">{dirty ? 'Non enregistré' : saved ? 'Enregistré' : ''}</span>
          <button type="button" aria-disabled={!dirty || !!busy} onClick={() => dirty && void run('save', () => patch(changes))} className={`${barButton} bg-white text-coal`}>
            {busy === 'save' ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </article>
  )
}

function Suggestions({ quote, value, onPick }: { quote: string; value: string; onPick: (pull: string) => void }) {
  const all = sentences(quote).filter((s) => s !== value)
  if (value || !all.length) return null
  return (
    <div>
      <p className="mb-2 text-sm text-soft">Ou choisissez une phrase :</p>
      <ul className="flex flex-wrap gap-2">
        {all.map((s) => (
          <li key={s} className="min-w-0"><button type="button" onClick={() => onPick(s)} className="min-h-[44px] rounded-[22px] bg-muted px-4 py-2 text-left text-sm leading-snug transition-colors duration-200 hover:bg-line">{s}</button></li>
        ))}
      </ul>
    </div>
  )
}

/* Le lien du client : l'envoyer, ou en refaire un. */
function LinkCard({ item, busy, locked, onRenew }: { item: Avis; busy: boolean; locked: boolean; onRenew: () => void }) {
  const [copied, setCopied] = useState(false)
  const link = `${location.origin}/avis/${item.token}`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      prompt('Copiez ce lien :', link) // le navigateur refuse la copie automatique
    }
  }
  const renew = (label: string) => <Button as="button" type="button" tone="muted" icon="" disabled={busy || locked} onClick={onRenew} className="disabled:opacity-50">{busy ? 'Un instant…' : label}</Button>

  if (item.answeredAt)
    return (
      <Card title="Écrit par le client" text={`Reçu le ${longDate(item.answeredAt)}.`}>
        {item.status === 'publie' ? (
          <p className="text-pretty text-sm text-soft">Son lien est fermé. Pour qu’il corrige son avis, masquez-le d’abord.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {renew('Lui demander une correction')}
            <p className="min-w-0 flex-[1_1_220px] text-pretty text-sm text-soft">Vous obtenez un nouveau lien, avec son texte déjà rempli.</p>
          </div>
        )}
      </Card>
    )
  if (item.status === 'publie') return null
  return (
    <Card title="Le lien à envoyer" text={`Rien que pour ${item.author}. Il se ferme dès que l’avis est envoyé.`}>
      <p className="select-all break-all rounded-xl bg-muted px-4 py-3 text-[15px] leading-relaxed">{link}</p>
      <div className="flex flex-wrap gap-2">
        <Button as="button" type="button" icon="" onClick={() => void copy()}><span role="status">{copied ? 'Copié' : 'Copier le lien'}</span></Button>
        <Button tone="muted" icon="" href={`https://wa.me/?text=${encodeURIComponent(MESSAGE[item.lang](item.author, link))}`} target="_blank" rel="noopener noreferrer">
          <WhatsAppGlyph className="h-4 w-4 text-[#1FAF57]" /> Envoyer par WhatsApp
        </Button>
        {renew('Changer le lien')}
      </div>
    </Card>
  )
}

export const ProjectSelect = ({ id, projects, value, onChange, hint }: { id: string; projects: Projet[]; value: string; onChange: (v: string) => void; hint?: string }) => (
  <Select id={id} name="projectId" label="Projet" hint={hint} value={value} onChange={(e) => onChange(e.target.value)}>
    <option value="">Aucun</option>
    {projects.map((p) => (
      <option key={p.id} value={p.id}>{p.name}</option>
    ))}
  </Select>
)
export const LangSelect = ({ id, label, value, onChange }: { id: string; label: string; value: Avis['lang']; onChange: (v: Avis['lang']) => void }) => (
  <Select id={id} label={label} value={value} onChange={(e) => onChange(e.target.value as Avis['lang'])}>
    <option value="fr">Français</option>
    <option value="en">Anglais</option>
  </Select>
)
