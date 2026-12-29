import { asc, eq } from 'drizzle-orm'
import { database } from '../../db/client'
import { projects } from '../../db/schema'
import type { Bindings } from '../../env'

export type ProjectRow = typeof projects.$inferSelect

/* Ce que le public reçoit : ni l'identifiant, ni les dates, ni l'état. */
const toPublic = ({ id, createdAt, updatedAt, publishedAt, status, position, ...rest }: ProjectRow) => rest
export type PublicProject = ReturnType<typeof toPublic>

/* Ce qu'il faut pour une carte : l'accueil n'a pas à charger toutes les pages. */
export const cardOf = ({ slug, name, pitch, category, badge, image, featured, points, links }: PublicProject) => ({ slug, name, pitch, category, badge, image, featured, points, link: links.find((l) => !l.url.startsWith('#')) ?? null })

const readPublished = async (env: Bindings) =>
  (await database(env).select().from(projects).where(eq(projects.status, 'publie')).orderBy(asc(projects.position), asc(projects.id))).map(toPublic)

/*
  La copie de secours : les projets publiés, recopiés à côté des images après
  chaque changement. Si la base ne répond plus, le site montre cette copie.
*/
const BACKUP = 'secours/projets.json'

export async function saveBackup(env: Bindings): Promise<void> {
  await env.IMAGES.put(BACKUP, JSON.stringify(await readPublished(env)))
}

export async function published(env: Bindings): Promise<PublicProject[]> {
  try {
    return await readPublished(env)
  } catch (error) {
    const backup = await env.IMAGES.get(BACKUP)
    if (!backup) throw error
    console.error('Base indisponible, copie de secours utilisée.', error)
    return backup.json<PublicProject[]>()
  }
}

/* La page d'un projet publié, et la carte du suivant pour continuer la visite. */
export async function projectPage(env: Bindings, slug: string) {
  const all = await published(env)
  const at = all.findIndex((p) => p.slug === slug)
  const project = all[at]
  if (!project) return null
  const next = all.length > 1 ? cardOf(all[(at + 1) % all.length]!) : null
  return { project, next, draft: false }
}

/* Un brouillon, à ne montrer qu'à la personne connectée. */
export async function draftPage(env: Bindings, slug: string) {
  const [row] = await database(env).select().from(projects).where(eq(projects.slug, slug))
  return row ? { project: toPublic(row), next: null, draft: true } : null
}

export type ProjectPage = NonNullable<Awaited<ReturnType<typeof projectPage>>>
