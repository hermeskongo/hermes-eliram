import { z } from 'zod'
import { REQUEST_STATUSES } from '../../db/schema'

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]{2,}$/
const PHONE = /^\+?[\d\s().-]+$/

/* Peut-on répondre à cette personne ? Un e-mail, ou un numéro avec ou sans indicatif. */
export function isReachable(contact: string): boolean {
  if (EMAIL.test(contact)) return true
  const digits = contact.replace(/\D/g, '').length
  return PHONE.test(contact) && digits >= 8 && digits <= 15
}

// Les caractères de contrôle n'ont rien à faire dans un formulaire.
const CONTROL = /[\u0000-\u0009\u000b-\u001f\u007f]/g
const line = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(CONTROL, ' ').replace(/\s+/g, ' ').trim())
    .pipe(z.string().max(max, `Ce champ dépasse ${max} caractères.`))
const paragraph = (max: number, message: string) =>
  z
    .string()
    .transform((s) => s.replace(/\r\n?/g, '\n').replace(CONTROL, ' ').trim())
    .pipe(z.string().max(max, message))

/* Ce que le formulaire public peut envoyer. Tout le reste (statut, notes…) est ignoré. */
export const newRequest = z.object({
  name: line(100).pipe(z.string().min(1, 'Indiquez votre nom.')),
  company: line(120).default(''),
  contact: line(160).pipe(z.string().refine(isReachable, 'Indiquez un e-mail ou un numéro valide, pour que je puisse vous répondre.')),
  type: line(60).pipe(z.string().min(1, 'Choisissez un type de projet.')),
  delay: line(40).default(''),
  message: paragraph(4000, 'Votre message dépasse 4 000 caractères.').default(''),
  website: z.string().default(''), // champ piège, invisible : seul un robot le remplit
})

/* Ce que l'espace privé peut changer sur une demande. */
export const requestChanges = z
  .object({
    status: z.enum(REQUEST_STATUSES, 'Statut inconnu.'),
    notes: paragraph(4000, 'Vos notes dépassent 4 000 caractères.'),
  })
  .partial()
  .refine((c) => c.status !== undefined || c.notes !== undefined, 'Rien à modifier.')

/* Les filtres de la liste. `before` : identifiant de la dernière demande affichée. */
export const requestFilters = z.object({
  status: z.enum(REQUEST_STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
  before: z.coerce.number().int().positive().optional(),
})
