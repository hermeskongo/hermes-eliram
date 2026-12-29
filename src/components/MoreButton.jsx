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
      className="mt-3 inline-flex min-h-[44px] items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-clay transition-colors duration-200 hover:text-sand"
    >
      {text}
      <svg
        viewBox="0 0 12 12"
        aria-hidden="true"
        className={`h-3 w-3 fill-none stroke-current transition-transform duration-500 ease-out motion-reduce:transition-none ${
          open ? 'rotate-180' : ''
        }`}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2 4.5l4 4 4-4" />
      </svg>
    </button>
  )
}
