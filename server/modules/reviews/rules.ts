import { z } from 'zod'
import { isWebUrl, line, paragraph } from '../../core/text'
import { REVIEW_LANGS, REVIEW_STATUSES } from '../../db/schema'

const author = line(80).pipe(z.string().min(1, 'Indiquez un nom.'))
const company = line(80)
const rating = z.number().int().min(0).max(5)
const quote = paragraph(3000)
const lang = z.enum(REVIEW_LANGS, 'Langue inconnue.')
const projectId = z.number().int().positive().nullable()

/* Un avis à recopier, ou un lien à envoyer (`invite`). */
export const newReview = z.object({ author, invite: z.boolean(), lang: lang.default('fr'), projectId: projectId.default(null) })

/* Tout ce que l'espace privé peut changer. Un champ absent ne bouge pas. */
export const reviewChanges = z
  .object({
    status: z.enum(REVIEW_STATUSES, 'Statut inconnu.'),
    quote,
    pull: line(160),
    lang,
    rating,
    author,
    company,
    detail: line(100),
    sourceLabel: line(40),
    sourceUrl: line(500).pipe(z.string().refine((url) => !url || isWebUrl(url), 'Ce lien doit commencer par https://')),
    projectId,
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Rien à modifier.')

/* Ce que le client peut envoyer depuis son lien. Tout le reste est ignoré. */
export const answer = z.object({
  quote: quote.pipe(z.string().min(1, 'Écrivez votre avis.')),
  rating: rating.default(0),
  author: author,
  company: company.default(''),
})

const bare = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/^[\s"'«»“”.,;:!?…-]+|[\s"'«»“”.,;:!?…-]+$/g, '')

/* Le titre d'un avis reprend ses mots. On ne fait rien dire au client. */
export const isFrom = (pull: string, quote: string) => !pull || (bare(pull) !== '' && bare(quote).includes(bare(pull)))
