import Cover from '../src/components/Cover'
import Button from '../src/ui/Button'
import Icon from '../src/ui/icons'
import type { Projet } from './api'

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
