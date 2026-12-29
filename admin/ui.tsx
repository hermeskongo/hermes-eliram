import Button from '../src/ui/Button'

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
