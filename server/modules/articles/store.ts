import { and, desc, eq } from 'drizzle-orm'
import { withBackup } from '../../core/backup'
import { typeset } from '../../core/text'
import { database } from '../../db/client'
import { articles } from '../../db/schema'
import type { Bindings } from '../../env'
import { minutesOf, toBlocks } from './text'

/* Ce qu'il faut pour une ligne de la liste ; le texte entier ne part qu'avec sa page. */
const CARD = { slug: articles.slug, title: articles.title, summary: articles.summary, topic: articles.topic, cover: articles.cover, minutes: articles.minutes, publishedAt: articles.publishedAt }
const NEWEST = [desc(articles.publishedAt), desc(articles.id)]

type Row = { slug: string; title: string; summary: string; topic: (typeof articles.$inferSelect)['topic']; cover: string; minutes: number; publishedAt: Date | string | null }
const cardOf = ({ slug, title, summary, topic, cover, minutes, publishedAt }: Row) => ({
  slug,
  title: typeset(title),
  summary: typeset(summary),
  topic,
  cover,
  minutes,
  date: publishedAt && new Date(publishedAt).toISOString(), // vide : jamais publié
})
export type ArticleCard = ReturnType<typeof cardOf>

/* La copie de secours porte tout ; d'habitude on ne lit que ce qu'il faut. */
const { read: everything, save: saveBackup } = withBackup('articles', (env) =>
  database(env).select({ ...CARD, body: articles.body }).from(articles).where(eq(articles.online, true)).orderBy(...NEWEST)
)
export { saveBackup }
async function orBackup<T>(env: Bindings, light: () => PromiseLike<T>, pick: (all: Awaited<ReturnType<typeof everything>>) => T): Promise<T> {
  try {
    return await light()
  } catch {
    return pick(await everything(env)) // réessaie la base, puis ouvre la copie
  }
}

/* Les articles en ligne, le plus récent d'abord. */
export async function publishedArticles(env: Bindings): Promise<ArticleCard[]> {
  const rows = await orBackup<Row[]>(env, () => database(env).select(CARD).from(articles).where(eq(articles.online, true)).orderBy(...NEWEST), (all) => all)
  return rows.map(cardOf)
}

/* Y a-t-il quelque chose à lire ? Sinon le lien « Articles » ne s'affiche pas. */
export const hasArticles = (env: Bindings): Promise<boolean> =>
  orBackup(env, async () => (await database(env).select({ id: articles.id }).from(articles).where(eq(articles.online, true)).limit(1)).length > 0, (all) => all.length > 0)

const pageOf = (row: Row & { body: string }) => ({ ...cardOf(row), blocks: toBlocks(row.body) })

/* Un article en ligne, et deux autres à lire ensuite : même rubrique d'abord. */
export async function articlePage(env: Bindings, slug: string) {
  const [row, all] = await Promise.all([
    orBackup<(Row & { body: string }) | undefined>(
      env,
      async () => (await database(env).select({ ...CARD, body: articles.body }).from(articles).where(and(eq(articles.slug, slug), eq(articles.online, true))))[0],
      (all) => all.find((a) => a.slug === slug)
    ),
    publishedArticles(env),
  ])
  if (!row) return null
  const others = all.filter((a) => a.slug !== slug)
  const more = [...others.filter((a) => a.topic === row.topic), ...others.filter((a) => a.topic !== row.topic)].slice(0, 2)
  return { article: pageOf(row), more, draft: false }
}

/* Ce qui n'est pas encore en ligne, à ne montrer qu'à la personne connectée. */
export async function articlePreview(env: Bindings, slug: string) {
  const [row] = await database(env).select().from(articles).where(eq(articles.slug, slug))
  if (!row) return null
  const content = { ...row, ...row.draft }
  return { article: pageOf({ ...content, minutes: minutesOf(content.body) }), more: [], draft: true }
}
