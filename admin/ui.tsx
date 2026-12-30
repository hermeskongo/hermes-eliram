import { useLayoutEffect, useRef, useState, type ChangeEvent, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import Cover from '../src/components/Cover'
import Button from '../src/ui/Button'
import Icon from '../src/ui/icons'
import type { Projet } from './api'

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

export type TextProps = { name: string; label: string; value: string; onChange: (value: string) => void; max?: number; rows?: number; hint?: string; placeholder?: string; error?: string }

export function Text({ name, label, value, onChange, max, rows, hint, placeholder, error }: TextProps) {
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

/* « Supprimer… », puis la confirmation, à la même place. */
export function Remove({ label, busy, onRemove }: { label: string; busy: boolean; onRemove: () => void }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <button type="button" onClick={() => setAsking(true)} className="h-11 text-sm font-medium text-danger underline-offset-4 hover:underline">{label}</button>
  return (
    <>
      <span className="text-sm font-medium">Supprimer définitivement ?</span>
      <span className="flex gap-2">
        <button type="button" disabled={busy} onClick={onRemove} className="h-11 rounded-full bg-danger px-5 text-sm font-medium text-white dark:text-coal">Supprimer</button>
        <Button as="button" type="button" tone="white" icon="" autoFocus onClick={() => setAsking(false)}>Annuler</Button>
      </span>
    </>
  )
}
