/* Petites icones au trait, toutes sur une grille de 24. */
const D = {
  arrow: 'M5 12h14M13 6l6 6-6 6',
  out: 'M7 17L17 7M8 7h9v9',
  down: 'M12 5v14M6 13l6 6 6-6',
  up: 'M12 19V5M6 11l6-6 6 6',
  chevron: 'M9 6l6 6-6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4',
  cart: 'M4 5h2l2 10h9l2-7H7M9.5 19.5h.01M16 19.5h.01',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20a7 7 0 0 1 14 0',
  card: 'M3 6h18v12H3zM3 10h18',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5',
}
export default function Icon({ name, className = 'h-4 w-4', width = 1.75 }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 fill-none stroke-current ${className}`} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      <path d={D[name]} />
    </svg>
  )
}
