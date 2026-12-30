const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })
const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })
const dayYear = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
const full = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

/* « 14:05 », « Hier », « 3 déc. » : le plus court qui suffit dans une liste. */
export function shortDate(iso: string, now = new Date()): string {
  const d = new Date(iso)
  const days = Math.round((midnight(now) - midnight(d)) / 864e5)
  if (days <= 0) return time.format(d)
  if (days === 1) return 'Hier'
  return (d.getFullYear() === now.getFullYear() ? day : dayYear).format(d)
}

export const dayDate = (iso: string) => dayYear.format(new Date(iso))
export const longDate = (iso: string) => full.format(new Date(iso))
