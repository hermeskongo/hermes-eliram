import { useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent, type InputHTMLAttributes, type ReactNode, type RefObject, type SelectHTMLAttributes } from 'react'
import Cover from '../src/components/Cover'
import Button from '../src/ui/Button'
import Icon from '../src/ui/icons'
import { messageOf, type Projet } from './api'

export const plural = (n: number, one: string) => `${n} ${one}${n > 1 ? 's' : ''}`

export const field =
  'block w-full rounded-xl bg-muted px-4 text-base text-ink ring-1 ring-ink/[0.08] transition-shadow duration-200 placeholder:text-soft/80 focus:outline-none focus:ring-2 focus:ring-accent'

/* Un message au milieu d'un espace vide : liste vide, panne… */
export function Notice({ title, text, action, onAction }: { title: string; text?: string; action?: string; onAction?: () => void }) {
  return (
    <div className="mx-auto max-w-[360px] py-16 text-center">
      <p className="text-balance text-lg font-medium tracking-[-0.02em]">{title}</p>
      {text && <p className="mt-2 text-pretty text-[15px] leading-relaxed text-soft">{text}</p>}
      {action && (
        <Button as="button" type="button" icon="" onClick={onAction} className="mt-6">
          {action}
        </Button>
      )}
    </div>
  )
}

/* Monter ou descendre d'un cran dans une liste. */
export const Move = ({ icon, label, disabled, onClick }: { icon: 'up' | 'down'; label: string; disabled: boolean; onClick: () => void }) => (
  <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="grid h-11 w-9 place-items-center rounded-full text-soft transition-colors duration-200 hover:text-ink disabled:opacity-25">
    <Icon name={icon} />
  </button>
)

/* L'image d'un projet en petit. Celle de QuakBox est dessinée par le site. */
export function Thumb({ p }: { p: Projet }) {
  if (p.image) return <Cover p={p} />
  const drawn = p.slug === 'quakbox'
  return <span className={`grid aspect-[3/2] w-full place-items-center text-sm font-medium ${drawn ? 'bg-accentsoft text-accentink' : 'bg-card text-soft'}`}>{drawn ? <Icon name="mail" /> : p.name.slice(0, 2)}</span>
}

/* Un bloc d'une fiche. */
export const Card = ({ title, text, children }: { title: string; text?: string; children: ReactNode }) => (
  <section className="rounded-[18px] bg-card p-5 shadow-tile sm:p-7">
    <h3 className="text-lg font-medium tracking-[-0.02em]">{title}</h3>
    {text && <p className="mt-1 text-sm text-soft">{text}</p>}
    <div className="mt-5 space-y-5">{children}</div>
  </section>
)

/* Une zone qui grandit avec son texte : rien n'est jamais caché. */
export function useFit(area: RefObject<HTMLTextAreaElement>, value: string, hidden = false) {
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
  }, [area, value, hidden])
}

export type TextProps = { name: string; label: string; value: string; onChange: (value: string) => void; max?: number; rows?: number; hint?: string; placeholder?: string; error?: string }

export function Text({ name, label, value, onChange, max, rows, hint, placeholder, error }: TextProps) {
  const area = useRef<HTMLTextAreaElement>(null)
  useFit(area, value)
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

export function Select({ id, label, hint, children, ...props }: { id: string; label: string; hint?: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-sm font-medium">{label}</label>
      <div className="relative">
        <select id={id} {...props} className={`${field} h-11 appearance-none pr-11`}>{children}</select>
        <Icon name="chevron" className="pointer-events-none absolute right-4 top-3.5 h-4 w-4 rotate-90 text-soft" />
      </div>
      {hint && <p className="mt-2 text-sm text-soft">{hint}</p>}
    </div>
  )
}

/* Un interrupteur : une case à cocher, dessinée. À placer dans un <label>. */
export const Switch = (props: InputHTMLAttributes<HTMLInputElement>) => (
  <>
    <input type="checkbox" role="switch" {...props} className="peer sr-only" />
    <span aria-hidden="true" className="relative h-7 w-12 shrink-0 rounded-full bg-ink/15 transition-colors duration-200 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform after:duration-200 peer-checked:bg-accent peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-disabled:opacity-50" />
  </>
)

/* Le bouton des barres sombres, en bas d'une fiche. */
export const barButton = 'h-11 shrink-0 rounded-full px-5 text-sm font-medium transition-opacity duration-200 hover:opacity-85 aria-disabled:cursor-default aria-disabled:opacity-40'

/* Un geste qui efface : on demande, à la même place. */
export function Confirm({ label, question, verb, busy, onConfirm }: { label: string; question: string; verb: string; busy: boolean; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <button type="button" onClick={() => setAsking(true)} className="h-11 text-sm font-medium text-danger underline-offset-4 hover:underline">{label}</button>
  return (
    <>
      <span className="text-sm font-medium">{question}</span>
      <span className="flex gap-2">
        <button type="button" disabled={busy} onClick={onConfirm} className="h-11 rounded-full bg-danger px-5 text-sm font-medium text-white dark:text-coal">{verb}</button>
        <Button as="button" type="button" tone="white" icon="" autoFocus onClick={() => setAsking(false)}>Annuler</Button>
      </span>
    </>
  )
}

export const Remove = ({ onRemove, ...props }: { label: string; busy: boolean; onRemove: () => void }) => <Confirm {...props} question="Supprimer définitivement ?" verb="Supprimer" onConfirm={onRemove} />

/* Le nom d'une nouvelle fiche, qui commence en brouillon. */
export function NewItem({ label, max, hidden, onCreate, onCancel }: { label: string; max: number; hidden: boolean; onCreate: (name: string) => Promise<void>; onCancel: () => void }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      await onCreate(name)
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }
  return (
    <form onSubmit={(e) => void submit(e)} className={`mt-5 rounded-[24px] bg-muted p-5 ${hidden ? 'hidden lg:block' : ''}`}>
      <label htmlFor="new-name" className="mb-2 block text-sm font-medium">{label}</label>
      <div className="flex flex-wrap gap-2">
        <input id="new-name" autoFocus required maxLength={max} value={name} onChange={(e) => (setName(e.target.value), setError(''))} aria-describedby="new-help" className={`${field} h-11 min-w-0 flex-[1_1_240px] !bg-card`} />
        <Button as="button" type="submit" icon="">Créer le brouillon</Button>
        <Button as="button" type="button" tone="white" icon="" onClick={onCancel}>Annuler</Button>
      </div>
      <p id="new-help" role={error ? 'alert' : undefined} className={`mt-2.5 text-sm ${error ? 'font-medium text-danger' : 'text-soft'}`}>{error || 'Rien n’est visible sur le site tant que vous ne publiez pas.'}</p>
    </form>
  )
}

// Ces formats précis : l'iPhone convertit alors lui-même ses photos HEIC.
const IMAGES = 'image/jpeg,image/png,image/webp'

/* `small` : une icône seule, dans une rangée d'outils. */
export function FileButton({ label, multiple, accept = IMAGES, small, icon = 'plus', onFiles }: { label: string; multiple?: boolean; accept?: string; small?: boolean; icon?: 'plus' | 'image'; onFiles: (files: File[]) => void }) {
  const shape = small ? 'grid h-10 w-10 shrink-0 place-items-center text-ink/75 hover:bg-muted hover:text-ink' : 'inline-flex h-11 items-center gap-2 bg-muted px-5 text-sm font-medium hover:bg-line'
  return (
    <label title={small ? label : undefined} className={`relative cursor-pointer rounded-full transition-colors duration-200 focus-within:ring-2 focus-within:ring-accent ${shape}`}>
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])])
          e.target.value = '' // pour pouvoir reprendre le même fichier
        }}
        className="sr-only"
      />
      <Icon name={icon} />
      <span className={small ? 'sr-only' : undefined}>{label}</span>
    </label>
  )
}

/* Déplace un élément d'une liste. */
export const shift = <T,>(all: T[], from: number, by: number): T[] => {
  const next = [...all]
  next.splice(from + by, 0, ...next.splice(from, 1))
  return next
}
export const RemoveRow = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="grid h-11 w-9 shrink-0 place-items-center rounded-full text-soft transition-colors duration-200 hover:text-danger">
    <Icon name="close" />
  </button>
)

type Column<K extends string> = { key: K; label: string; placeholder?: string; max: number; url?: boolean; long?: boolean }

/* Une case de la liste ; `long` : elle grandit avec son texte. */
type CellProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> & { long?: boolean; value: string; onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void }
function Cell({ long, ...props }: CellProps) {
  const area = useRef<HTMLTextAreaElement>(null)
  useFit(area, props.value)
  if (!long) return <input {...props} className={`${field} h-11 !bg-card`} />
  const { name, placeholder, maxLength, value, onChange, 'aria-label': label, 'aria-invalid': invalid } = props
  return <textarea ref={area} rows={1} name={name} placeholder={placeholder} maxLength={maxLength} value={value} onChange={onChange} aria-label={label} aria-invalid={invalid} className={`${field} resize-none overflow-hidden !bg-card py-2.5 leading-normal`} />
}

/* Une petite liste à deux colonnes : des liens, des chiffres, des réseaux. */
export function Rows<K extends string>({ name, legend, one, add = `Ajouter un ${one}`, max, columns, items, wrong, hint, onChange }: { name: string; legend: string; one: string; add?: string; max: number; columns: [Column<K>, Column<K>]; items: Record<K, string>[]; wrong?: string; hint?: string; onChange: (items: Record<K, string>[]) => void }) {
  const edit = (i: number, key: K, value: string) => onChange(items.map((row, j) => (j === i ? { ...row, [key]: value } : row)))
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <ul className="space-y-2">
        {items.map((row, i) => (
          <li key={i} className="flex items-center gap-2 rounded-2xl bg-muted p-2">
            <span className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,4fr)]">
              {columns.map((c) => (
                <Cell
                  key={c.key}
                  long={c.long}
                  name={`${name}.${i}.${c.key}`}
                  aria-label={`${c.label}, ${one} ${i + 1}`}
                  placeholder={c.placeholder}
                  maxLength={c.max}
                  value={row[c.key]}
                  onChange={(e) => edit(i, c.key, e.target.value)}
                  aria-invalid={wrong === `${name}.${i}.${c.key}` || undefined}
                  {...(c.url && { inputMode: 'url' as const, autoCapitalize: 'none', spellCheck: false })}
                />
              ))}
            </span>
            <span className="flex shrink-0">
              {items.length > 1 && (
                <span className="hidden sm:flex">
                  <Move icon="up" label={`Monter : ${one} ${i + 1}`} disabled={i === 0} onClick={() => onChange(shift(items, i, -1))} />
                  <Move icon="down" label={`Descendre : ${one} ${i + 1}`} disabled={i === items.length - 1} onClick={() => onChange(shift(items, i, 1))} />
                </span>
              )}
              <RemoveRow label={`Retirer : ${one} ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))} />
            </span>
          </li>
        ))}
      </ul>
      {hint && <p className="mt-2 text-pretty text-sm text-soft">{hint}</p>}
      {items.length < max && (
        <Button as="button" type="button" tone="muted" icon="" onClick={() => onChange([...items, { [columns[0].key]: '', [columns[1].key]: '' } as Record<K, string>])} className="mt-3">
          <Icon name="plus" /> {add}
        </Button>
      )}
    </fieldset>
  )
}

/* Un message d'erreur en haut d'un écran, avec de quoi recommencer. */
export const Failure = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <p role="alert" className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
    {message}
    <button type="button" onClick={onRetry} className="underline underline-offset-4">Réessayer</button>
  </p>
)
