import Icon from '../ui/icons'

/*
  « Voir plus / Voir moins » : le meme bouton partout ou un contenu est replie
  (avis clients, sujets du formulaire de contact).
*/
export default function MoreButton({ open, onToggle, controls, label }) {
  const text = open ? 'Voir moins' : 'Voir plus'
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={controls}
      aria-label={label ? `${text} ${label}` : undefined}
      className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-accentink"
    >
      {text}
      <Icon name="chevron" className={`h-3.5 w-3.5 transition-transform duration-500 motion-reduce:transition-none ${open ? '-rotate-90' : 'rotate-90'}`} width={2.2} />
    </button>
  )
}
