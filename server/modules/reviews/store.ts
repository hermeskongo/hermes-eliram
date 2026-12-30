import { and, asc, eq } from 'drizzle-orm'
import { withBackup } from '../../core/backup'
import { database } from '../../db/client'
import { projects, reviews } from '../../db/schema'

/* Ce que le public reçoit. Surtout pas le lien secret du client. */
const shown = {
  quote: reviews.quote,
  pull: reviews.pull,
  lang: reviews.lang,
  rating: reviews.rating,
  author: reviews.author,
  company: reviews.company,
  detail: reviews.detail,
  sourceLabel: reviews.sourceLabel,
  sourceUrl: reviews.sourceUrl,
  project: { slug: projects.slug, name: projects.name }, // null si le projet n'est pas en ligne
}

const { read: publishedReviews, save: saveBackup } = withBackup('avis', (env) =>
  database(env)
    .select(shown)
    .from(reviews)
    .leftJoin(projects, and(eq(projects.id, reviews.projectId), eq(projects.status, 'publie')))
    .where(eq(reviews.status, 'publie'))
    .orderBy(asc(reviews.position), asc(reviews.id))
)
export { publishedReviews, saveBackup }

export type PublicReview = Awaited<ReturnType<typeof publishedReviews>>[number]
